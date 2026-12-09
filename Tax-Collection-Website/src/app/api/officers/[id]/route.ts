import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { OfficerRole } from "@prisma/client";
import { getSessionOfficer } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "officers:update",
    { limit: 60, windowMs: 60_000 }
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
      { error: "Only ADMIN officers can update tax collectors." },
      { status: 403, headers }
    );
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.officer.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Tax collector not found." },
        { status: 404, headers }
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
        { error: "Collector name cannot be empty." },
        { status: 400, headers }
      );
    }
    if (!wardAssigned) {
      return NextResponse.json(
        { error: "Please assign at least one ward." },
        { status: 400, headers }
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
        createdAt: true,
        _count: {
          select: { collections: true },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        officerId: session.officerId,
        actorType: "OFFICER",
        action: "OFFICER_UPDATED",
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
      { success: true, officer: updated },
      { status: 200, headers }
    );
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to update tax collector.";
    console.error("PATCH /api/officers/[id] error:", err);
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "officers:delete",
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
      { error: "Only ADMIN officers can delete tax collector registrations." },
      { status: 403, headers }
    );
  }

  try {
    const { id } = await context.params;
    if (id === session.officerId) {
      return NextResponse.json(
        { error: "You cannot delete your own active Admin account." },
        { status: 400, headers }
      );
    }

    const existing = await prisma.officer.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Tax collector not found." },
        { status: 404, headers }
      );
    }

    await prisma.officer.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        officerId: session.officerId,
        actorType: "OFFICER",
        action: "OFFICER_DELETED",
        entityType: "Officer",
        entityId: id,
        details: {
          employeeId: existing.employeeId,
          name: existing.name,
          email: existing.email,
          role: existing.role,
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
      err instanceof Error ? err.message : "Failed to delete tax collector.";
    console.error("DELETE /api/officers/[id] error:", err);
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}
