import { NextResponse } from "next/server";
import {
  Prisma,
  PropertyUsage,
  TaxCategory,
  TaxStatus,
} from "@prisma/client";
import { getOfficerWardScope, isWardAllowed } from "@/lib/ward-scope";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/whatsapp-bot";

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "taxes:list", {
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
    Math.max(1, parseInt(searchParams.get("limit") || "6", 10) || 6)
  );
  const category = searchParams.get("category") || "ALL";
  const statusFilter = searchParams.get("status") || "ALL";
  const search = (searchParams.get("search") || "").trim();
  const cleanedNumeric = search.replace(/[₹,\s]|^rs\.?\s*/gi, "");
  const parsedAmount = /^\d+(\.\d+)?$/.test(cleanedNumeric)
    ? Number(cleanedNumeric)
    : null;

  const wardScopeWhere: Prisma.TaxRecordWhereInput = scope.wards
    ? { property: { wardNo: { in: scope.wards } } }
    : {};

  const where: Prisma.TaxRecordWhereInput = {
    ...wardScopeWhere,
    ...(category !== "ALL" ? { category: category as TaxCategory } : {}),
    ...(statusFilter !== "ALL" ? { status: statusFilter as TaxStatus } : {}),
    ...(search
      ? {
          OR: [
            { assessmentId: { contains: search, mode: "insensitive" } },
            { title: { contains: search, mode: "insensitive" } },
            { citizen: { name: { contains: search, mode: "insensitive" } } },
            { citizen: { phone: { contains: search, mode: "insensitive" } } },
            {
              property: {
                parcelOrShopNo: { contains: search, mode: "insensitive" },
              },
            },
            { property: { wardNo: { contains: search, mode: "insensitive" } } },
            ...(parsedAmount !== null && Number.isFinite(parsedAmount)
              ? [
                  { totalAmount: parsedAmount },
                  { baseAmount: parsedAmount },
                  { penaltyAmount: parsedAmount },
                ]
              : []),
          ],
        }
      : {}),
  };

  const [total, rawTaxes, allSummaryRows] = await Promise.all([
    prisma.taxRecord.count({ where }),
    prisma.taxRecord.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      include: {
        citizen: true,
        property: true,
        payment: {
          include: {
            invoice: true,
            collectedByOfficer: {
              select: { name: true, employeeId: true },
            },
          },
        },
      },
    }),
    prisma.taxRecord.findMany({
      where: wardScopeWhere,
      select: {
        status: true,
        totalAmount: true,
        payment: { select: { channel: true } },
      },
    }),
  ]);

  const taxes = rawTaxes.map((t) => ({
    ...t,
    baseAmount: Number(t.baseAmount),
    penaltyAmount: Number(t.penaltyAmount),
    rebateAmount: Number(t.rebateAmount),
    totalAmount: Number(t.totalAmount),
    payment: t.payment
      ? {
          ...t.payment,
          amount: Number(t.payment.amount),
        }
      : null,
  }));

  const totalDue = allSummaryRows
    .filter((t) => t.status !== "PAID")
    .reduce((acc, t) => acc + Number(t.totalAmount), 0);

  const totalPaid = allSummaryRows
    .filter((t) => t.status === "PAID")
    .reduce((acc, t) => acc + Number(t.totalAmount), 0);

  const whatsappCollected = allSummaryRows
    .filter((t) => t.status === "PAID" && t.payment?.channel === "WHATSAPP")
    .reduce((acc, t) => acc + Number(t.totalAmount), 0);

  return NextResponse.json(
    {
      taxes,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        totalDue,
        totalPaid,
        whatsappCollected,
        pendingCount: allSummaryRows.filter((t) => t.status !== "PAID").length,
        paidCount: allSummaryRows.filter((t) => t.status === "PAID").length,
      },
    },
    { headers }
  );
}

export async function POST(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "taxes:create", {
    limit: 30,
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
    const body = await req.json();
    const {
      citizenName,
      citizenPhone,
      wardNo,
      parcelOrShopNo,
      zone,
      usageType,
      areaSqFt,
      address,
      category,
      title,
      financialYear,
      baseAmount,
      penaltyAmount = 0,
      dueDate,
      status = "PENDING",
    } = body;

    if (wardNo && !isWardAllowed(officer, String(wardNo))) {
      return NextResponse.json(
        {
          error: `You are only authorized to create assessments in your assigned ward(s): ${officer.wards?.join(", ") || "None"}.`,
        },
        { status: 403, headers }
      );
    }

    if (
      !citizenName ||
      !citizenPhone ||
      !wardNo ||
      !parcelOrShopNo ||
      !category ||
      !title ||
      baseAmount === undefined
    ) {
      return NextResponse.json(
        { error: "Please fill all required citizen, property, and tax fields." },
        { status: 400, headers }
      );
    }

    const normalizedPhone = normalizePhone(String(citizenPhone));
    const base = Number(baseAmount);
    const penalty = Number(penaltyAmount || 0);
    const total = base + penalty;

    if (Number.isNaN(base) || base <= 0) {
      return NextResponse.json(
        { error: "Base tax amount must be a positive number." },
        { status: 400, headers }
      );
    }

    const prefixMap: Record<string, string> = {
      PROPERTY_TAX: "PROP",
      SHOP_RENT_TAX: "SHOP",
      WATER_TAX: "WATR",
      TRADE_LICENSE: "TRDE",
    };
    const prefix = prefixMap[category] || "TAX";
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const assessmentId = `${prefix}-${new Date().getFullYear()}-${suffix}`;

    const created = await prisma.$transaction(async (tx) => {
      const citizen = await tx.citizen.upsert({
        where: { phone: normalizedPhone },
        update: {
          name: String(citizenName),
          wardNo: String(wardNo),
          address: String(address || "Municipal Ward"),
        },
        create: {
          citizenId: `CIT-${new Date().getFullYear()}-${Math.floor(
            1000 + Math.random() * 9000
          )}`,
          name: String(citizenName),
          phone: normalizedPhone,
          address: String(address || "Municipal Ward"),
          wardNo: String(wardNo),
        },
      });

      const property = await tx.property.upsert({
        where: { parcelOrShopNo: String(parcelOrShopNo).toUpperCase() },
        update: {
          wardNo: String(wardNo),
          zone: String(zone || "Central Zone"),
          address: String(address || citizen.address),
        },
        create: {
          parcelOrShopNo: String(parcelOrShopNo).toUpperCase(),
          citizenId: citizen.id,
          wardNo: String(wardNo),
          zone: String(zone || "Central Zone"),
          usageType: (usageType as PropertyUsage) || PropertyUsage.RESIDENTIAL,
          areaSqFt: Number(areaSqFt || 1000),
          address: String(address || citizen.address),
        },
      });

      const taxRecord = await tx.taxRecord.create({
        data: {
          citizenId: citizen.id,
          propertyId: property.id,
          assessmentId,
          category: category as TaxCategory,
          title: String(title),
          financialYear: String(financialYear || "2026-27"),
          baseAmount: base,
          penaltyAmount: penalty,
          rebateAmount: 0,
          totalAmount: total,
          dueDate: dueDate
            ? new Date(String(dueDate))
            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          status: (status as TaxStatus) || TaxStatus.PENDING,
        },
      });

      await tx.auditLog.create({
        data: {
          officerId: officer.officerId,
          actorType: "OFFICER",
          action: "ASSESSMENT_CREATED",
          entityType: "TaxRecord",
          entityId: taxRecord.id,
          details: {
            assessmentId,
            citizenPhone: normalizedPhone,
            parcelOrShopNo: property.parcelOrShopNo,
            totalAmount: total,
          },
        },
      });

      return taxRecord;
    });

    return NextResponse.json(
      {
        success: true,
        taxRecord: {
          ...created,
          baseAmount: Number(created.baseAmount),
          penaltyAmount: Number(created.penaltyAmount),
          rebateAmount: Number(created.rebateAmount),
          totalAmount: Number(created.totalAmount),
        },
      },
      { status: 201, headers }
    );
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to create tax record.";
    console.error("POST /api/taxes error:", err);
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}
