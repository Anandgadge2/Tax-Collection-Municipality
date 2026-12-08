import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, signOfficerToken } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "auth:login", {
    limit: 15,
    windowMs: 60_000,
  });
  if (blockedResponse) return blockedResponse;

  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Officer email and password are required." },
        { status: 400, headers }
      );
    }

    const officer = await prisma.officer.findUnique({
      where: { email: String(email).toLowerCase() },
    });

    if (!officer || !officer.isActive) {
      return NextResponse.json(
        {
          error:
            "Access denied. Only active Municipality Officers can access this portal.",
        },
        { status: 401, headers }
      );
    }

    const valid = await bcrypt.compare(String(password), officer.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid officer credentials." },
        { status: 401, headers }
      );
    }

    const token = await signOfficerToken({
      officerId: officer.id,
      employeeId: officer.employeeId,
      email: officer.email,
      name: officer.name,
      role: officer.role,
      wardAssigned: officer.wardAssigned,
    });

    await prisma.auditLog.create({
      data: {
        officerId: officer.id,
        actorType: "OFFICER",
        action: "OFFICER_LOGIN",
        entityType: "Officer",
        entityId: officer.id,
        details: { employeeId: officer.employeeId, role: officer.role },
      },
    });

    const res = NextResponse.json(
      {
        officer: {
          id: officer.id,
          employeeId: officer.employeeId,
          name: officer.name,
          email: officer.email,
          role: officer.role,
          wardAssigned: officer.wardAssigned,
        },
      },
      { headers }
    );

    res.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return res;
  } catch (err) {
    console.error("Officer login error:", err);
    return NextResponse.json(
      { error: "Login failed." },
      { status: 500, headers }
    );
  }
}
