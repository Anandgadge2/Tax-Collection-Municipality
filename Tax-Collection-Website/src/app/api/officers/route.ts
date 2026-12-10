import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { OfficerRole } from "@prisma/client";
import { getSessionOfficer } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

const DEFAULT_WARDS = [
  "Ward-01",
  "Ward-02",
  "Ward-03",
  "Ward-04",
  "Ward-05",
  "Ward-06",
  "Ward-07",
  "Ward-08",
  "Ward-09",
  "Ward-10",
];

function formatWards(wards: unknown): string | null {
  if (!Array.isArray(wards)) return null;
  const cleaned = Array.from(
    new Set(
      wards
        .map((w) => String(w).trim())
        .filter(Boolean)
    )
  );
  if (cleaned.length === 0) return null;
  if (cleaned.includes("ALL")) return "ALL";
  return cleaned.join(", ");
}

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "officers:list", {
    limit: 60,
    windowMs: 60_000,
  });
  if (blockedResponse) return blockedResponse;

  const session = await getSessionOfficer();
  if (!session) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }
  if (session.role !== OfficerRole.ADMIN) {
    return NextResponse.json(
      { error: "Admin privileges required to manage tax collectors." },
      { status: 403, headers }
    );
  }

  const [officers, propWards] = await Promise.all([
    prisma.officer.findMany({
      where: {
        role: { in: [OfficerRole.ADMIN, OfficerRole.TAX_COLLECTOR] },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        employeeId: true,
        name: true,
        email: true,
        role: true,
        wardAssigned: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: { collections: true },
        },
        subordinateUsers: {
          where: { role: OfficerRole.WARD_USER },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            employeeId: true,
            name: true,
            wardAssigned: true,
            isActive: true,
          },
        },
      },
    }),
    prisma.property.findMany({
      select: { wardNo: true },
      distinct: ["wardNo"],
      orderBy: { wardNo: "asc" },
    }),
  ]);

  const availableWards = Array.from(
    new Set([...DEFAULT_WARDS, ...propWards.map((p) => p.wardNo)])
  ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  return NextResponse.json(
    { officers, availableWards },
    {
      headers: {
        ...headers,
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "officers:create",
    { limit: 30, windowMs: 60_000 }
  );
  if (blockedResponse) return blockedResponse;

  const session = await getSessionOfficer();
  if (!session) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }
  if (session.role !== OfficerRole.ADMIN) {
    return NextResponse.json(
      { error: "Only ADMIN officers can register new tax collectors." },
      { status: 403, headers }
    );
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const employeeId = String(body.employeeId || "").trim().toUpperCase();
    const password = String(body.password || "");
    const roleRaw = String(body.role || OfficerRole.TAX_COLLECTOR);
    const wardAssigned = formatWards(body.wards);

    if (!name || !email || !employeeId || !password) {
      return NextResponse.json(
        {
          error:
            "Name, Employee ID, Official Email, and Password are required.",
        },
        { status: 400, headers }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400, headers }
      );
    }

    if (!wardAssigned) {
      return NextResponse.json(
        { error: "Please assign at least one ward to the tax collector." },
        { status: 400, headers }
      );
    }

    const existing = await prisma.officer.findFirst({
      where: {
        OR: [{ email }, { employeeId }],
      },
    });
    if (existing) {
      return NextResponse.json(
        {
          error:
            existing.email === email
              ? "An officer with this email already exists."
              : "An officer with this Employee ID already exists.",
        },
        { status: 409, headers }
      );
    }

    const role =
      roleRaw === OfficerRole.ADMIN
        ? OfficerRole.ADMIN
        : OfficerRole.TAX_COLLECTOR;

    const passwordHash = await bcrypt.hash(password, 10);

    const created = await prisma.officer.create({
      data: {
        name,
        email,
        employeeId,
        passwordHash,
        role,
        wardAssigned,
        isActive: true,
      },
      select: {
        id: true,
        employeeId: true,
        name: true,
        email: true,
        role: true,
        wardAssigned: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: { collections: true },
        },
        subordinateUsers: {
          where: { role: OfficerRole.WARD_USER },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            employeeId: true,
            name: true,
            wardAssigned: true,
            isActive: true,
          },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        officerId: session.officerId,
        actorType: "OFFICER",
        action: "OFFICER_REGISTERED",
        entityType: "Officer",
        entityId: created.id,
        details: {
          employeeId: created.employeeId,
          name: created.name,
          role: created.role,
          wardAssigned: created.wardAssigned,
        },
      },
    });

    return NextResponse.json(
      { success: true, officer: created },
      { status: 201, headers }
    );
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to register tax collector.";
    console.error("POST /api/officers error:", err);
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}
