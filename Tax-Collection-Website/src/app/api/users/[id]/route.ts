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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { blockedResponse, headers } = enforceRateLimit(req, "users:update", {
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
      { error: "Not authorized to manage Ward Users." },
      { status: 403, headers }
    );
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.officer.findUnique({ where: { id } });
    if (!existing || existing.role !== OfficerRole.WARD_USER) {
      return NextResponse.json(
        { error: "Ward User not found." },
        { status: 404, headers }
      );
    }

    if (
      scope.role !== OfficerRole.ADMIN &&
      existing.createdByOfficerId !== scope.officerId
    ) {
      return NextResponse.json(
        { error: "You can only edit Ward Users you created." },
        { status: 403, headers }
      );
    }

    const body = await req.json();
    const name =
      typeof body.name === "string" ? body.name.trim() : existing.name;
    const wardAssigned =
      body.wards !== undefined
        ? formatWards(body.wards)
        : existing.wardAssigned;
    const isActive =
      typeof body.isActive === "boolean" ? body.isActive : existing.isActive;
    const rawPassword =
      typeof body.password === "string" ? body.password : "";

    if (!name) {
      return NextResponse.json(
        { error: "User name cannot be empty." },
        { status: 400, headers }
      );
    }
    if (!wardAssigned) {
      return NextResponse.json(
        { error: "Please assign at least one ward." },
        { status: 400, headers }
      );
    }

    const requestedWards = parseAssignedWards(wardAssigned);
    const unauthorizedWard = requestedWards.find(
      (w) => !isWardAllowed(scope, w)
    );
    if (unauthorizedWard) {
      return NextResponse.json(
        {
          error: `You cannot assign ${unauthorizedWard} outside your assigned wards.`,
        },
        { status: 403, headers }
      );
    }

    if (rawPassword.length > 0 && rawPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters long." },
        { status: 400, headers }
      );
    }

    const passwordHash =
      rawPassword.length >= 6
        ? await bcrypt.hash(rawPassword, 10)
        : undefined;

    const updated = await prisma.officer.update({
      where: { id },
      data: {
        name,
        wardAssigned,
        isActive,
        ...(passwordHash ? { passwordHash } : {}),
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
        action: "WARD_USER_UPDATED",
        entityType: "Officer",
        entityId: updated.id,
        details: {
          employeeId: updated.employeeId,
          previousName: existing.name,
          newName: updated.name,
          previousWard: existing.wardAssigned,
          newWard: updated.wardAssigned,
          isActive: updated.isActive,
          passwordUpdated: Boolean(passwordHash),
        },
      },
    });

    return NextResponse.json(
      { success: true, user: updated },
      { status: 200, headers }
    );
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to update ward user.";
    console.error("PATCH /api/users/[id] error:", err);
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { blockedResponse, headers } = enforceRateLimit(req, "users:delete", {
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
      { error: "Not authorized to delete Ward Users." },
      { status: 403, headers }
    );
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.officer.findUnique({ where: { id } });
    if (!existing || existing.role !== OfficerRole.WARD_USER) {
      return NextResponse.json(
        { error: "Ward User not found." },
        { status: 404, headers }
      );
    }

    if (
      scope.role !== OfficerRole.ADMIN &&
      existing.createdByOfficerId !== scope.officerId
    ) {
      return NextResponse.json(
        { error: "You can only delete Ward Users you created." },
        { status: 403, headers }
      );
    }

    await prisma.officer.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        officerId: scope.officerId,
        actorType: "OFFICER",
        action: "WARD_USER_DELETED",
        entityType: "Officer",
        entityId: id,
        details: {
          employeeId: existing.employeeId,
          name: existing.name,
          email: existing.email,
          wardAssigned: existing.wardAssigned,
        },
      },
    });

    return NextResponse.json(
      { success: true, deletedId: id },
      { status: 200, headers }
    );
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to delete ward user.";
    console.error("DELETE /api/users/[id] error:", err);
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}
