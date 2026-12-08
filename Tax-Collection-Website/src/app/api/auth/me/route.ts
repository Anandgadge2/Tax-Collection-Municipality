import { NextResponse } from "next/server";
import { getSessionOfficer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSessionOfficer();
  if (!session) {
    return NextResponse.json({ officer: null }, { status: 401 });
  }

  const officer = await prisma.officer.findUnique({
    where: { id: session.officerId },
    select: {
      id: true,
      employeeId: true,
      name: true,
      email: true,
      role: true,
      wardAssigned: true,
      isActive: true,
    },
  });

  if (!officer || !officer.isActive) {
    return NextResponse.json({ officer: null }, { status: 401 });
  }

  return NextResponse.json({ officer });
}
