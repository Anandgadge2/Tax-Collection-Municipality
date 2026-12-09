import { NextResponse } from "next/server";
import { Prisma, TaxStatus } from "@prisma/client";
import { getOfficerWardScope } from "@/lib/ward-scope";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import {
  encodeAsciiUnicode,
  localizedCategoryLabel,
} from "@/lib/whatsapp-i18n";

function sanitizeForDb(text: string): string {
  return text.replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "");
}

function formatBotINR(amount: number | Prisma.Decimal): string {
  const num = Number(amount);
  return `Rs. ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(num)}`;
}

export async function POST(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "whatsapp:reminder",
    { limit: 60, windowMs: 60_000 }
  );
  if (blockedResponse) return blockedResponse;

  const officer = await getOfficerWardScope();
  if (!officer) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const taxRecordId =
      typeof body.taxRecordId === "string" ? body.taxRecordId.trim() : "";
    const mode =
      body.mode === "broadcast_overdue" ? "broadcast_overdue" : "single";

    if (mode === "single" && !taxRecordId) {
      return NextResponse.json(
        { error: "taxRecordId is required for single reminder." },
        { status: 400, headers }
      );
    }

    const wardScope = officer.wards
      ? { property: { wardNo: { in: officer.wards } } }
      : {};

    const records = await prisma.taxRecord.findMany({
      where:
        mode === "broadcast_overdue"
          ? { ...wardScope, status: TaxStatus.OVERDUE }
          : { ...wardScope, id: taxRecordId, status: { not: TaxStatus.PAID } },
      include: {
        citizen: true,
        property: true,
      },
      orderBy: { dueDate: "asc" },
    });

    if (records.length === 0) {
      return NextResponse.json(
        {
          error:
            mode === "broadcast_overdue"
              ? "No overdue tax assessments found to broadcast."
              : "Unpaid tax assessment not found.",
        },
        { status: 404, headers }
      );
    }

    // Group by citizen so each citizen receives one consolidated official notice
    const byCitizen = new Map<string, typeof records>();
    for (const rec of records) {
      const list = byCitizen.get(rec.citizenId) ?? [];
      list.push(rec);
      byCitizen.set(rec.citizenId, list);
    }

    const notifiedPhones: string[] = [];

    for (const [, citizenRecords] of byCitizen) {
      const citizen = citizenRecords[0].citizen;
      const totalPayable = citizenRecords.reduce(
        (sum, r) => sum + Number(r.totalAmount),
        0
      );

      const session = await prisma.whatsAppSession.upsert({
        where: { phone: citizen.phone },
        update: { step: "SELECT_TAX", selectedTaxId: null },
        create: { phone: citizen.phone, step: "SELECT_TAX" },
      });

      const buildItemLines = (l: "en" | "hi" | "or") =>
        citizenRecords
          .map((r, idx) => {
            const cat = localizedCategoryLabel(r.category, l);
            const dueStr = new Date(r.dueDate).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            });
            if (l === "hi") {
              return (
                `${idx + 1}. *${cat}* (${r.assessmentId})\n` +
                `   इकाई: ${r.property.parcelOrShopNo} (${r.property.wardNo})\n` +
                `   मूल: ${formatBotINR(r.baseAmount)} + जुर्माना: ${formatBotINR(r.penaltyAmount)}\n` +
                `   *देय: ${formatBotINR(r.totalAmount)}* | देय तिथि: ${dueStr}`
              );
            }
            if (l === "or") {
              return (
                `${idx + 1}. *${cat}* (${r.assessmentId})\n` +
                `   ୟୁନିଟ୍: ${r.property.parcelOrShopNo} (${r.property.wardNo})\n` +
                `   ମୂଳ: ${formatBotINR(r.baseAmount)} + ଜରିମାନା: ${formatBotINR(r.penaltyAmount)}\n` +
                `   *ଦେୟ: ${formatBotINR(r.totalAmount)}* | ଶେଷ ତାରିଖ: ${dueStr}`
              );
            }
            return (
              `${idx + 1}. *${cat}* (${r.assessmentId})\n` +
              `   Unit: ${r.property.parcelOrShopNo} (${r.property.wardNo})\n` +
              `   Base: ${formatBotINR(r.baseAmount)} + Penalty: ${formatBotINR(r.penaltyAmount)}\n` +
              `   *Payable: ${formatBotINR(r.totalAmount)}* | Due: ${dueStr}`
            );
          })
          .join("\n\n");

      const enText =
        `[OVERDUE] *OFFICIAL MUNICIPAL TAX REMINDER NOTICE*\n\n` +
        `Dear *${citizen.name}* (${citizen.citizenId}),\n` +
        `This is an official reminder from the Municipality Revenue Department regarding your pending/overdue tax assessment(s):\n\n` +
        `${buildItemLines("en")}\n\n` +
        `*Total Payable: ${formatBotINR(totalPayable)}*\n` +
        `Issued by: ${officer.name} (${officer.employeeId})\n\n` +
        `Tap *View & Pay* below to settle now and receive your Official Receipt, Invoice & Acknowledgement.`;

      const hiText =
        `[OVERDUE] *आधिकारिक नगरपालिका कर अनुस्मारक सूचना*\n\n` +
        `प्रिय *${citizen.name}* (${citizen.citizenId}),\n` +
        `नगरपालिका राजस्व विभाग की ओर से आपके लंबित/अतिदेय कर आकलन के संबंध में यह आधिकारिक अनुस्मारक है:\n\n` +
        `${buildItemLines("hi")}\n\n` +
        `*कुल देय राशि: ${formatBotINR(totalPayable)}*\n` +
        `जारीकर्ता: ${officer.name} (${officer.employeeId})\n\n` +
        `तुरंत भुगतान करने और अपनी आधिकारिक रसीद, चालान व पावती प्राप्त करने के लिए नीचे *देखें और भुगतान करें* पर टैप करें।`;

      const orText =
        `[OVERDUE] *ଅଫିସିଆଲ୍ ପୌରପାଳିକା ଟିକସ ସ୍ମାରକ ବିଜ୍ଞପ୍ତି*\n\n` +
        `ପ୍ରିୟ *${citizen.name}* (${citizen.citizenId}),\n` +
        `ଆପଣଙ୍କର ବାକି/ଅତିଦେୟ ଟିକସ ସମ୍ବନ୍ଧରେ ପୌରପାଳିକା ରାଜସ୍ୱ ବିଭାଗ ପକ୍ଷରୁ ଏହା ଏକ ଅଫିସିଆଲ୍ ସ୍ମାରକ ବିଜ୍ଞପ୍ତି:\n\n` +
        `${buildItemLines("or")}\n\n` +
        `*ମୋଟ ଦେୟ ରାଶି: ${formatBotINR(totalPayable)}*\n` +
        `ଜାରି କରିଛନ୍ତି: ${officer.name} (${officer.employeeId})\n\n` +
        `ଏବେ ପୈଠ କରିବାକୁ ଓ ଅଫିସିଆଲ୍ ରସିଦ, ଇନଭଏସ୍ ଏବଂ ସ୍ୱୀକୃତି ପାଇବାକୁ ତଳେ *ଦେଖନ୍ତୁ ଓ ପୈଠ କରନ୍ତୁ* ଉପରେ ଟ୍ୟାପ୍ କରନ୍ତୁ।`;

      const quickReplies = [
        { label: "View & Pay", value: "view and pay" },
        { label: "View Taxes & Dues", value: "view taxes" },
        { label: "Paid Receipts & Invoices", value: "history" },
      ];

      const cleanEn = sanitizeForDb(enText);
      await prisma.chatMessage.create({
        data: {
          sessionId: session.id,
          sender: "BOT",
          text: cleanEn,
          metadata: {
            quickReplies,
            reminderBroadcast: true,
            i18n: {
              en: cleanEn,
              hi: encodeAsciiUnicode(hiText),
              or: encodeAsciiUnicode(orText),
            },
          } as unknown as Prisma.InputJsonValue,
        },
      });

      notifiedPhones.push(citizen.phone);
    }

    await prisma.auditLog.create({
      data: {
        officerId: officer.officerId,
        actorType: "OFFICER",
        action:
          mode === "broadcast_overdue"
            ? "WHATSAPP_OVERDUE_BROADCAST_SENT"
            : "WHATSAPP_OVERDUE_REMINDER_SENT",
        entityType: "TaxRecord",
        entityId: mode === "broadcast_overdue" ? "BROADCAST" : records[0].id,
        details: {
          mode,
          assessmentCount: records.length,
          citizenCount: notifiedPhones.length,
          phones: notifiedPhones,
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        sentCount: records.length,
        citizenCount: notifiedPhones.length,
        notifiedPhones,
        primaryPhone: notifiedPhones[0] ?? null,
      },
      { status: 200, headers }
    );
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Failed to send WhatsApp overdue reminder.";
    console.error("WhatsApp reminder error:", err);
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}
