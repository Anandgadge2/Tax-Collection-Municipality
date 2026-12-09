import { NextResponse } from "next/server";
import { TaxStatus } from "@prisma/client";
import { getOfficerWardScope, isWardAllowed } from "@/lib/ward-scope";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { blockedResponse, headers } = enforceRateLimit(req, "taxes:update", {
    limit: 60,
    windowMs: 60_000,
  });
  if (blockedResponse) return blockedResponse;

  const officer = await getOfficerWardScope();
  if (!officer) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }

  try {
    const { id } = await context.params;
    const body = await req.json();

    const existing = await prisma.taxRecord.findUnique({
      where: { id },
      include: { property: { select: { wardNo: true } } },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Tax assessment not found." },
        { status: 404, headers }
      );
    }

    if (!isWardAllowed(officer, existing.property.wardNo)) {
      return NextResponse.json(
        { error: "You are not authorized to modify assessments outside your assigned ward(s)." },
        { status: 403, headers }
      );
    }

    if (existing.status === TaxStatus.PAID) {
      return NextResponse.json(
        { error: "Paid tax assessments are locked in the immutable audit ledger." },
        { status: 400, headers }
      );
    }

    const nextBase =
      body.baseAmount !== undefined
        ? Number(body.baseAmount)
        : Number(existing.baseAmount);
    const nextPenalty =
      body.penaltyAmount !== undefined
        ? Number(body.penaltyAmount)
        : Number(existing.penaltyAmount);
    const nextRebate =
      body.rebateAmount !== undefined
        ? Number(body.rebateAmount)
        : Number(existing.rebateAmount);

    if (
      Number.isNaN(nextBase) ||
      nextBase <= 0 ||
      Number.isNaN(nextPenalty) ||
      nextPenalty < 0 ||
      Number.isNaN(nextRebate) ||
      nextRebate < 0
    ) {
      return NextResponse.json(
        { error: "Invalid tax financial amounts." },
        { status: 400, headers }
      );
    }

    const nextTotal = Math.max(0, nextBase + nextPenalty - nextRebate);
    const requestedStatus = body.status as TaxStatus | undefined;

    if (
      requestedStatus &&
      requestedStatus !== TaxStatus.PENDING &&
      requestedStatus !== TaxStatus.OVERDUE
    ) {
      return NextResponse.json(
        { error: "Use counter collection to settle an assessment as PAID." },
        { status: 400, headers }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.taxRecord.update({
        where: { id: existing.id },
        data: {
          title: body.title ? String(body.title).trim() : existing.title,
          baseAmount: nextBase,
          penaltyAmount: nextPenalty,
          rebateAmount: nextRebate,
          totalAmount: nextTotal,
          status: requestedStatus ?? existing.status,
          dueDate: body.dueDate ? new Date(String(body.dueDate)) : existing.dueDate,
        },
        include: {
          citizen: true,
          property: true,
        },
      });

      await tx.auditLog.create({
        data: {
          officerId: officer.officerId,
          actorType: "OFFICER",
          action: "ASSESSMENT_UPDATED",
          entityType: "TaxRecord",
          entityId: record.id,
          details: {
            assessmentId: record.assessmentId,
            previousStatus: existing.status,
            newStatus: record.status,
            previousTotal: Number(existing.totalAmount),
            newTotal: Number(record.totalAmount),
          },
        },
      });

      return record;
    });

    return NextResponse.json(
      {
        success: true,
        taxRecord: {
          ...updated,
          baseAmount: Number(updated.baseAmount),
          penaltyAmount: Number(updated.penaltyAmount),
          rebateAmount: Number(updated.rebateAmount),
          totalAmount: Number(updated.totalAmount),
        },
      },
      { headers }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update tax record.";
    return NextResponse.json({ error: message }, { status: 500, headers });
  }
}
