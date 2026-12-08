import { NextResponse } from "next/server";
import { EnquiryStatus, Prisma } from "@prisma/client";
import { getSessionOfficer } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "enquiries:update",
    { limit: 60, windowMs: 60_000 }
  );
  if (blockedResponse) return blockedResponse;

  const officer = await getSessionOfficer();
  if (!officer) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const nextStatus = body.status as EnquiryStatus | undefined;
    const officerNotes =
      body.officerNotes !== undefined ? String(body.officerNotes).trim() : undefined;
    const notifyWhatsApp = Boolean(body.notifyWhatsApp);

    const existing = await prisma.citizenEnquiry.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Citizen enquiry not found." },
        { status: 404, headers }
      );
    }

    if (nextStatus && !Object.values(EnquiryStatus).includes(nextStatus)) {
      return NextResponse.json(
        { error: "Invalid enquiry status." },
        { status: 400, headers }
      );
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        const [enquiry, session] = await Promise.all([
          tx.citizenEnquiry.update({
            where: { id: existing.id },
            data: {
              status: nextStatus ?? existing.status,
              officerNotes:
                officerNotes !== undefined
                  ? officerNotes
                  : existing.officerNotes,
              resolvedByOfficerId: officer.officerId,
            },
            include: {
              citizen: {
                select: {
                  id: true,
                  citizenId: true,
                  name: true,
                  phone: true,
                  wardNo: true,
                },
              },
              resolvedByOfficer: {
                select: { name: true, employeeId: true },
              },
            },
          }),
          notifyWhatsApp
            ? tx.whatsAppSession.upsert({
                where: { phone: existing.phone },
                update: {},
                create: { phone: existing.phone, step: "MENU" },
              })
            : Promise.resolve(null),
        ]);

        const postOps: Promise<unknown>[] = [
          tx.auditLog.create({
            data: {
              officerId: officer.officerId,
              actorType: "OFFICER",
              action: "ENQUIRY_UPDATED",
              entityType: "CitizenEnquiry",
              entityId: enquiry.id,
              details: {
                enquiryCode: enquiry.enquiryCode,
                previousStatus: existing.status,
                newStatus: enquiry.status,
                notifyWhatsApp,
              },
            },
          }),
        ];

        if (notifyWhatsApp && session) {
          const msgText =
            `*Officer Update (${enquiry.enquiryCode})*\n` +
            `Status: *${enquiry.status}*\n` +
            `Handled By: ${officer.name} (${officer.employeeId})\n` +
            (enquiry.officerNotes ? `Note: ${enquiry.officerNotes}` : "");

          postOps.push(
            tx.chatMessage.create({
              data: {
                sessionId: session.id,
                sender: "BOT",
                text: msgText.replace(/[^\x09\x0A\x0D\x20-\x7E]/g, ""),
                metadata: {
                  quickReplies: [
                    { label: "Check Enquiry Status", value: "enquiry status" },
                    { label: "View Taxes & Dues", value: "view taxes" },
                    { label: "Main Menu", value: "menu" },
                  ],
                } as unknown as Prisma.InputJsonValue,
              },
            })
          );
        }

        await Promise.all(postOps);

        return enquiry;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return NextResponse.json({ success: true, enquiry: updated }, { headers });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update enquiry.";
    return NextResponse.json({ error: message }, { status: 500, headers });
  }
}
