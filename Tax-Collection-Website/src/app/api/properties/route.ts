import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getOfficerWardScope } from "@/lib/ward-scope";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "properties:list",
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

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(
    50,
    Math.max(1, parseInt(searchParams.get("limit") || "6", 10) || 6)
  );
  const search = (searchParams.get("search") || "").trim();

  const where: Prisma.PropertyWhereInput = {
    ...(scope.wards ? { wardNo: { in: scope.wards } } : {}),
    ...(search
      ? {
          OR: [
            { parcelOrShopNo: { contains: search, mode: "insensitive" } },
            { wardNo: { contains: search, mode: "insensitive" } },
            { address: { contains: search, mode: "insensitive" } },
            { citizen: { name: { contains: search, mode: "insensitive" } } },
            { citizen: { phone: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [total, rawProperties] = await Promise.all([
    prisma.property.count({ where }),
    prisma.property.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ wardNo: "asc" }, { parcelOrShopNo: "asc" }],
      include: {
        citizen: true,
        taxRecords: {
          include: {
            payment: {
              include: { invoice: true },
            },
          },
        },
      },
    }),
  ]);

  const properties = rawProperties.map((p) => ({
    ...p,
    taxRecords: p.taxRecords.map((t) => ({
      ...t,
      baseAmount: Number(t.baseAmount),
      penaltyAmount: Number(t.penaltyAmount),
      rebateAmount: Number(t.rebateAmount),
      totalAmount: Number(t.totalAmount),
      payment: t.payment
        ? { ...t.payment, amount: Number(t.payment.amount) }
        : null,
    })),
  }));

  return NextResponse.json(
    {
      properties,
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
