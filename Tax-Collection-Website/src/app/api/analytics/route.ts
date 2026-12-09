import { NextResponse } from "next/server";
import { getOfficerWardScope } from "@/lib/ward-scope";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "analytics:summary",
    { limit: 120, windowMs: 60_000 }
  );
  if (blockedResponse) return blockedResponse;

  const scope = await getOfficerWardScope();
  if (!scope) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }

  const wardFilter = scope.wards ? { wardNo: { in: scope.wards } } : {};

  const [taxes, properties, payments, openEnquiriesCount, activeSessionsCount] =
    await Promise.all([
      prisma.taxRecord.findMany({
        where: scope.wards ? { property: wardFilter } : undefined,
        include: {
          citizen: true,
          property: true,
          payment: true,
        },
      }),
      prisma.property.findMany({
        where: scope.wards ? wardFilter : undefined,
        select: { id: true, wardNo: true, usageType: true },
      }),
      prisma.payment.findMany({
        where: scope.wards
          ? { taxRecord: { property: wardFilter } }
          : undefined,
        select: { amount: true, channel: true, paidAt: true },
      }),
      prisma.citizenEnquiry.count({
        where: { status: { in: ["OPEN", "IN_REVIEW"] } },
      }),
      prisma.whatsAppSession.count(),
    ]);

  let totalBilled = 0;
  let totalCollected = 0;
  let totalPending = 0;
  let totalOverdue = 0;

  const categoryMap: Record<
    string,
    { category: string; collected: number; due: number; count: number }
  > = {
    PROPERTY_TAX: { category: "PROPERTY_TAX", collected: 0, due: 0, count: 0 },
    SHOP_RENT_TAX: { category: "SHOP_RENT_TAX", collected: 0, due: 0, count: 0 },
    WATER_TAX: { category: "WATER_TAX", collected: 0, due: 0, count: 0 },
    TRADE_LICENSE: { category: "TRADE_LICENSE", collected: 0, due: 0, count: 0 },
  };

  const wardMap: Record<
    string,
    {
      wardNo: string;
      propertiesCount: number;
      collected: number;
      due: number;
      overdueCount: number;
    }
  > = {};

  for (const prop of properties) {
    if (!wardMap[prop.wardNo]) {
      wardMap[prop.wardNo] = {
        wardNo: prop.wardNo,
        propertiesCount: 0,
        collected: 0,
        due: 0,
        overdueCount: 0,
      };
    }
    wardMap[prop.wardNo].propertiesCount += 1;
  }

  const priorityFollowUps: {
    id: string;
    assessmentId: string;
    title: string;
    category: string;
    status: string;
    totalAmount: number;
    citizenName: string;
    citizenPhone: string;
    parcelOrShopNo: string;
    wardNo: string;
    dueDate: string;
  }[] = [];

  for (const t of taxes) {
    const amt = Number(t.totalAmount);
    totalBilled += amt;

    const catBucket = categoryMap[t.category];
    if (catBucket) catBucket.count += 1;

    const ward = t.property.wardNo;
    if (!wardMap[ward]) {
      wardMap[ward] = {
        wardNo: ward,
        propertiesCount: 0,
        collected: 0,
        due: 0,
        overdueCount: 0,
      };
    }

    if (t.status === "PAID") {
      totalCollected += amt;
      if (catBucket) catBucket.collected += amt;
      wardMap[ward].collected += amt;
    } else {
      if (t.status === "OVERDUE") {
        totalOverdue += amt;
        wardMap[ward].overdueCount += 1;
      } else {
        totalPending += amt;
      }
      if (catBucket) catBucket.due += amt;
      wardMap[ward].due += amt;

      priorityFollowUps.push({
        id: t.id,
        assessmentId: t.assessmentId,
        title: t.title,
        category: t.category,
        status: t.status,
        totalAmount: amt,
        citizenName: t.citizen.name,
        citizenPhone: t.citizen.phone,
        parcelOrShopNo: t.property.parcelOrShopNo,
        wardNo: t.property.wardNo,
        dueDate: t.dueDate.toISOString(),
      });
    }
  }

  priorityFollowUps.sort((a, b) => {
    if (a.status === "OVERDUE" && b.status !== "OVERDUE") return -1;
    if (a.status !== "OVERDUE" && b.status === "OVERDUE") return 1;
    return b.totalAmount - a.totalAmount;
  });

  let whatsappAmount = 0;
  let whatsappCount = 0;
  let counterAmount = 0;
  let counterCount = 0;

  for (const p of payments) {
    const amt = Number(p.amount);
    if (p.channel === "WHATSAPP") {
      whatsappAmount += amt;
      whatsappCount += 1;
    } else {
      counterAmount += amt;
      counterCount += 1;
    }
  }

  const collectionRate =
    totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;

  return NextResponse.json(
    {
      overview: {
        totalBilled,
        totalCollected,
        totalPending,
        totalOverdue,
        collectionRate,
        totalAssessments: taxes.length,
        totalProperties: properties.length,
        openEnquiriesCount,
        activeSessionsCount,
      },
      channels: {
        whatsapp: { amount: whatsappAmount, count: whatsappCount },
        counter: { amount: counterAmount, count: counterCount },
      },
      categories: Object.values(categoryMap),
      wards: Object.values(wardMap).sort((a, b) =>
        a.wardNo.localeCompare(b.wardNo)
      ),
      priorityFollowUps: priorityFollowUps.slice(0, 6),
    },
    { headers }
  );
}
