import { PaymentChannel, Prisma, TaxCategory, TaxStatus } from "@prisma/client";
import { prisma } from "./prisma";

function randomCode(len: number): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function formatINR(amount: number | Prisma.Decimal): string {
  const num = Number(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function categoryLabel(category: TaxCategory): string {
  switch (category) {
    case "PROPERTY_TAX":
      return "Property Tax";
    case "SHOP_RENT_TAX":
      return "Shop Rent Tax";
    case "WATER_TAX":
      return "Water & Sanitation Tax";
    case "TRADE_LICENSE":
      return "Trade License Fee";
  }
}

export async function processTaxPayment(
  taxRecordId: string,
  channel: PaymentChannel,
  collectedByOfficerId?: string
) {
  const existing = await prisma.taxRecord.findUnique({
    where: { id: taxRecordId },
    include: {
      citizen: true,
      property: true,
      payment: { include: { invoice: true } },
    },
  });

  if (!existing) {
    throw new Error("Tax assessment record not found.");
  }

  if (existing.status === TaxStatus.PAID && existing.payment) {
    return {
      taxRecord: existing,
      payment: existing.payment,
      invoice: existing.payment.invoice,
      alreadyPaid: true,
    };
  }

  const year = new Date().getFullYear();
  const txRef = `TXN-${channel === "WHATSAPP" ? "WA" : "CTR"}-${year}-${randomCode(6)}`;
  const invoiceNumber = `INV-${year}-${randomCode(5)}`;
  const acknowledgementNumber = `ACK-${year}-${randomCode(6)}`;
  const receiptNumber = `RCP-${year}-${randomCode(6)}`;

  const snapshot = {
    citizenName: existing.citizen.name,
    citizenId: existing.citizen.citizenId,
    citizenPhone: existing.citizen.phone,
    parcelOrShopNo: existing.property.parcelOrShopNo,
    wardNo: existing.property.wardNo,
    zone: existing.property.zone,
    usageType: existing.property.usageType,
    areaSqFt: existing.property.areaSqFt,
    propertyAddress: existing.property.address,
    assessmentId: existing.assessmentId,
    taxTitle: existing.title,
    category: existing.category,
    financialYear: existing.financialYear,
    baseAmount: Number(existing.baseAmount),
    penaltyAmount: Number(existing.penaltyAmount),
    rebateAmount: Number(existing.rebateAmount),
    totalAmount: Number(existing.totalAmount),
    channel,
  };

  const result = await prisma.$transaction(async (tx) => {
    const updatedTax = await tx.taxRecord.update({
      where: { id: existing.id },
      data: { status: TaxStatus.PAID },
      include: { citizen: true, property: true },
    });

    const payment = await tx.payment.create({
      data: {
        citizenId: existing.citizenId,
        taxRecordId: existing.id,
        collectedByOfficerId: collectedByOfficerId ?? null,
        amount: existing.totalAmount,
        channel,
        transactionRef: txRef,
        status: "SUCCESS",
      },
    });

    const invoice = await tx.invoice.create({
      data: {
        paymentId: payment.id,
        invoiceNumber,
        acknowledgementNumber,
        receiptNumber,
        snapshotJson: snapshot as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.auditLog.create({
      data: {
        officerId: collectedByOfficerId ?? null,
        actorType: channel === "WHATSAPP" ? "WHATSAPP_BOT" : "OFFICER",
        action:
          channel === "WHATSAPP"
            ? "WHATSAPP_PAYMENT_SETTLED"
            : "COUNTER_PAYMENT_COLLECTED",
        entityType: "TaxRecord",
        entityId: existing.id,
        details: {
          assessmentId: existing.assessmentId,
          invoiceNumber,
          acknowledgementNumber,
          receiptNumber,
          amount: Number(existing.totalAmount),
        } as unknown as Prisma.InputJsonValue,
      },
    });

    return { taxRecord: updatedTax, payment, invoice, alreadyPaid: false };
  });

  return result;
}
