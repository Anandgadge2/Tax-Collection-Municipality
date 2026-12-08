import { NextResponse } from "next/server";
import { getSessionOfficer } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "citizens:list", {
    limit: 120,
    windowMs: 60_000,
  });
  if (blockedResponse) return blockedResponse;

  const officer = await getSessionOfficer();
  if (!officer) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }

  const citizens = await prisma.citizen.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      citizenId: true,
      name: true,
      phone: true,
      wardNo: true,
    },
  });

  return NextResponse.json({ citizens }, { headers });
}
