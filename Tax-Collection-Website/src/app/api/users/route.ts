import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { OfficerRole } from "@prisma/client";
import {
  getOfficerWardScope,
  isWardAllowed,
  parseAssignedWards,
} from "@/lib/ward-scope";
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

function canManageWardUsers(scope: {
  role: OfficerRole;
  isUnrestricted: boolean;
  wards: string[] | null;
}): boolean {
  if (scope.role === OfficerRole.ADMIN) return true;
  if (scope.role === OfficerRole.TAX_COLLECTOR) {
    return scope.isUnrestricted || (scope.wards?.length ?? 0) > 1;
  }
  return false;
}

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
  return cleaned.join(", ");
}

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "users:list", {
    limit: 60,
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

  if (!canManageWardUsers(scope)) {
    return NextResponse.json(
      {
        error:
          "Only Admins or Tax Collectors with multiple assigned wards can manage Ward Users.",
      },
      { status: 403, headers }
    );
  }

  const [allWardUsers, propWards] = await Promise.all([
    prisma.officer.findMany({
      where: {
        role: OfficerRole.WARD_USER,
        ...(scope.role === OfficerRole.ADMIN
          ? {}
          : { createdByOfficerId: scope.officerId }),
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
        createdByOfficerId: true,
        createdByOfficer: {
          select: { name: true, employeeId: true },
        },
        createdAt: true,
        _count: {
          select: { collections: true },
        },
      },
    }),
    prisma.property.findMany({
      select: { wardNo: true },
      distinct: ["wardNo"],
      orderBy: { wardNo: "asc" },
    }),
  ]);

  const allSystemWards = Array.from(
    new Set([...DEFAULT_WARDS, ...propWards.map((p) => p.wardNo)])
  ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const assignableWards =
    scope.isUnrestricted || !scope.wards
      ? allSystemWards
      : scope.wards.sort((a, b) =>
          a.localeCompare(b, undefined, { numeric: true })
        );

  return NextResponse.json(
    { users: allWardUsers, assignableWards },
    {
      headers: {
        ...headers,
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "users:create", {
    limit: 30,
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

  if (!canManageWardUsers(scope)) {
    return NextResponse.json(
      {
        error:
          "Only Admins or Tax Collectors with multiple assigned wards can add Ward Users.",
      },
      { status: 403, headers }
    );
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const employeeId = String(body.employeeId || "").trim().toUpperCase();
    const password = String(body.password || "");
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
        { error: "Please assign at least one ward to the user." },
        { status: 400, headers }
      );
    }

    const requestedWards = parseAssignedWards(wardAssigned);
    if (
      requestedWards.some((w) => w.toUpperCase() === "ALL") &&
      scope.role !== OfficerRole.ADMIN
    ) {
      return NextResponse.json(
        { error: "Only Admins can assign ALL wards." },
        { status: 403, headers }
      );
    }

    const unauthorizedWard = requestedWards.find(
      (w) => !isWardAllowed(scope, w)
    );
    if (unauthorizedWard) {
      return NextResponse.json(
        {
          error: `You cannot assign ${unauthorizedWard}. You can only assign wards under your jurisdiction (${scope.wards?.join(", ")}).`,
        },
        { status: 403, headers }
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
              ? "An account with this email already exists."
              : "An account with this Employee ID already exists.",
        },
        { status: 409, headers }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const created = await prisma.officer.create({
      data: {
        name,
        email,
        employeeId,
        passwordHash,
        role: OfficerRole.WARD_USER,
        wardAssigned,
        isActive: true,
        createdByOfficerId: scope.officerId,
      },
      select: {
        id: true,
        employeeId: true,
        name: true,
        email: true,
        role: true,
        wardAssigned: true,
        isActive: true,
        createdByOfficerId: true,
        createdByOfficer: {
          select: { name: true, employeeId: true },
        },
        createdAt: true,
        _count: {
          select: { collections: true },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        officerId: scope.officerId,
        actorType: "OFFICER",
        action: "WARD_USER_REGISTERED",
        entityType: "Officer",
        entityId: created.id,
        details: {
          employeeId: created.employeeId,
          name: created.name,
          wardAssigned: created.wardAssigned,
          delegatedBy: scope.employeeId,
        },
      },
    });

    return NextResponse.json(
      { success: true, user: created },
      { status: 201, headers }
    );
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to register ward user.";
    console.error("POST /api/users error:", err);
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}
