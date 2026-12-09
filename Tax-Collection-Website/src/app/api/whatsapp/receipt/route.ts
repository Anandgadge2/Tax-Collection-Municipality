import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";
import { generateOfficialReceiptPdf } from "@/lib/pdf-receipt";

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `+91${digits}`;
  if (digits.startsWith("91") && digits.length === 12) return `+${digits}`;
  return `+${digits}`;
}

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "whatsapp:receipt-download",
    { limit: 60, windowMs: 60_000 }
  );
  if (blockedResponse) return blockedResponse;

  const { searchParams } = new URL(req.url);
  const invoiceNumber = (searchParams.get("invoiceNumber") || "").trim();
  const phone = normalizePhone(searchParams.get("phone") || "");
  const format = (searchParams.get("format") || "json").toLowerCase();

  if (!invoiceNumber || !phone) {
    return NextResponse.json(
      { error: "invoiceNumber and phone are required." },
      { status: 400, headers }
    );
  }

  const invoice = await prisma.invoice.findUnique({
    where: { invoiceNumber },
    include: {
      payment: {
        include: {
          citizen: true,
          taxRecord: {
            include: { property: true },
          },
        },
      },
    },
  });

  if (
    !invoice ||
    normalizePhone(invoice.payment.citizen.phone) !== phone
  ) {
    return NextResponse.json(
      { error: "Official receipt not found for this citizen." },
      { status: 404, headers }
    );
  }

  const { payment } = invoice;
  const { citizen, taxRecord } = payment;

  if (format !== "pdf") {
    return NextResponse.json(
      {
        invoice: {
          citizenName: citizen.name,
          citizenId: citizen.citizenId,
          citizenPhone: citizen.phone,
          parcelOrShopNo: taxRecord.property.parcelOrShopNo,
          wardNo: taxRecord.property.wardNo,
          assessmentId: taxRecord.assessmentId,
          taxTitle: taxRecord.title,
          category: taxRecord.category,
          location: taxRecord.property.address || taxRecord.property.zone,
          financialYear: taxRecord.financialYear,
          baseAmount: Number(taxRecord.baseAmount),
          penaltyAmount: Number(taxRecord.penaltyAmount),
          totalAmount: Number(payment.amount),
          channel: payment.channel,
          transactionRef: payment.transactionRef,
          invoiceNumber: invoice.invoiceNumber,
          acknowledgementNumber: invoice.acknowledgementNumber,
          receiptNumber: invoice.receiptNumber,
          paidAt: payment.paidAt.toISOString(),
        },
      },
      {
        status: 200,
        headers: {
          ...headers,
          "Cache-Control": "no-store",
        },
      }
    );
  }

  const paidAtFormatted = new Date(payment.paidAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  const pdfBytes = generateOfficialReceiptPdf({
    invoiceNumber: invoice.invoiceNumber,
    receiptNumber: invoice.receiptNumber,
    acknowledgementNumber: invoice.acknowledgementNumber,
    transactionRef: payment.transactionRef,
    channel: payment.channel,
    paidAt: paidAtFormatted,
    citizenName: citizen.name,
    citizenId: citizen.citizenId,
    citizenPhone: citizen.phone,
    parcelOrShopNo: taxRecord.property.parcelOrShopNo,
    wardNo: taxRecord.property.wardNo,
    zone: taxRecord.property.zone,
    assessmentId: taxRecord.assessmentId,
    taxTitle: taxRecord.title,
    category: taxRecord.category,
    financialYear: taxRecord.financialYear,
    baseAmount: Number(taxRecord.baseAmount),
    penaltyAmount: Number(taxRecord.penaltyAmount),
    rebateAmount: Number(taxRecord.rebateAmount),
    totalAmount: Number(payment.amount),
  });

  const safeFilename = invoice.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, "");

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      ...headers,
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="CivicTax-Receipt-${safeFilename}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
