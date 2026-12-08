import { NextResponse } from "next/server";
import { EnquiryStatus, Prisma } from "@prisma/client";
import { getSessionOfficer } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "enquiries:list",
    { limit: 120, windowMs: 60_000 }
  );
  if (blockedResponse) return blockedResponse;

  const officer = await getSessionOfficer();
  if (!officer) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "ALL";
  const search = (searchParams.get("search") || "").trim();

  const where: Prisma.CitizenEnquiryWhereInput = {
    ...(status === "ALL"
      ? { status: { not: "CLOSED" } }
      : { status: status as EnquiryStatus }),
    ...(search
      ? {
          OR: [
            { enquiryCode: { contains: search, mode: "insensitive" } },
            { phone: { contains: search, mode: "insensitive" } },
            { subject: { contains: search, mode: "insensitive" } },
            { message: { contains: search, mode: "insensitive" } },
            { citizen: { name: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [enquiries, allCounts] = await Promise.all([
    prisma.citizenEnquiry.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      take: 50,
      include: {
        citizen: {
          select: { id: true, citizenId: true, name: true, phone: true, wardNo: true },
        },
        resolvedByOfficer: {
          select: { name: true, employeeId: true },
        },
      },
    }),
    prisma.citizenEnquiry.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const counts = {
    OPEN: 0,
    IN_REVIEW: 0,
    RESOLVED: 0,
    CLOSED: 0,
  };
  for (const row of allCounts) {
    counts[row.status] = row._count._all;
  }

  return NextResponse.json({ enquiries, counts }, { headers });
}
