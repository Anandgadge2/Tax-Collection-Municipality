import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getOfficerWardScope } from "@/lib/ward-scope";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "invoices:list", {
    limit: 120,
    windowMs: 60_000,
  });
  if (blockedResponse) return blockedResponse;

  const scope = await getOfficerWardScope();
  if (!scope) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(
    50,
    Math.max(1, parseInt(searchParams.get("limit") || "8", 10) || 8)
  );
  const search = (searchParams.get("search") || "").trim();
  const cleanedNumeric = search.replace(/[₹,\s]|^rs\.?\s*/gi, "");
  const parsedAmount = /^\d+(\.\d+)?$/.test(cleanedNumeric)
    ? Number(cleanedNumeric)
    : null;

  const where: Prisma.InvoiceWhereInput = {
    ...(scope.wards
      ? {
          payment: {
            taxRecord: { property: { wardNo: { in: scope.wards } } },
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { invoiceNumber: { contains: search, mode: "insensitive" } },
            {
              acknowledgementNumber: {
                contains: search,
                mode: "insensitive",
              },
            },
            { receiptNumber: { contains: search, mode: "insensitive" } },
            {
              payment: {
                citizen: { name: { contains: search, mode: "insensitive" } },
              },
            },
            ...(parsedAmount !== null && Number.isFinite(parsedAmount)
              ? [
                  { payment: { amount: parsedAmount } },
                  { payment: { taxRecord: { totalAmount: parsedAmount } } },
                  { payment: { taxRecord: { baseAmount: parsedAmount } } },
                ]
              : []),
          ],
        }
      : {}),
  };

  const [total, rawInvoices] = await Promise.all([
    prisma.invoice.count({ where }),
    prisma.invoice.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { issuedAt: "desc" },
      include: {
        payment: {
          include: {
            citizen: true,
            collectedByOfficer: {
              select: { name: true, employeeId: true },
            },
            taxRecord: {
              include: { property: true },
            },
          },
        },
      },
    }),
  ]);

  const invoices = rawInvoices.map((inv) => ({
    ...inv,
    payment: {
      ...inv.payment,
      amount: Number(inv.payment.amount),
      taxRecord: {
        ...inv.payment.taxRecord,
        baseAmount: Number(inv.payment.taxRecord.baseAmount),
        penaltyAmount: Number(inv.payment.taxRecord.penaltyAmount),
        rebateAmount: Number(inv.payment.taxRecord.rebateAmount),
        totalAmount: Number(inv.payment.taxRecord.totalAmount),
      },
    },
  }));

  return NextResponse.json(
    {
      invoices,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
    { headers }
  );
}
