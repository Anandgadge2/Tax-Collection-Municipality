import { NextResponse } from "next/server";
import { PaymentChannel } from "@prisma/client";
import { getSessionOfficer } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { processTaxPayment } from "@/lib/tax-service";

export async function POST(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "payments:counter",
    { limit: 30, windowMs: 60_000 }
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
    const body = await req.json();
    const { taxRecordId } = body;

    if (!taxRecordId) {
      return NextResponse.json(
        { error: "taxRecordId is required." },
        { status: 400, headers }
      );
    }

    const result = await processTaxPayment(
      String(taxRecordId),
      PaymentChannel.OFFICER_COUNTER,
      officer.officerId
    );

    return NextResponse.json(
      {
        success: true,
        invoice: result.invoice,
        payment: {
          ...result.payment,
          amount: Number(result.payment.amount),
        },
      },
      { headers }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payment failed.";
    return NextResponse.json({ error: message }, { status: 400, headers });
  }
}
