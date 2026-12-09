import { OfficerRole } from "@prisma/client";
import { getSessionOfficer } from "./auth";
import { prisma } from "./prisma";

export interface OfficerWardScope {
  officerId: string;
  employeeId: string;
  name: string;
  role: OfficerRole;
  wardAssigned: string | null;
  isUnrestricted: boolean;
  /** null when unrestricted (ADMIN or ALL); otherwise array of assigned ward names */
  wards: string[] | null;
}

export function parseAssignedWards(
  wardAssigned: string | null | undefined
): string[] {
  if (!wardAssigned) return [];
  return Array.from(
    new Set(
      wardAssigned
        .split(",")
        .map((w) => w.trim())
        .filter(Boolean)
    )
  );
}

export async function getOfficerWardScope(): Promise<OfficerWardScope | null> {
  const session = await getSessionOfficer();
  if (!session) return null;

  const officer = await prisma.officer.findUnique({
    where: { id: session.officerId },
    select: {
      id: true,
      employeeId: true,
      name: true,
      role: true,
      wardAssigned: true,
      isActive: true,
    },
  });

  if (!officer || !officer.isActive) return null;

  const parsed = parseAssignedWards(officer.wardAssigned);
  const isUnrestricted =
    officer.role === OfficerRole.ADMIN ||
    parsed.some((w) => w.toUpperCase() === "ALL");

  return {
    officerId: officer.id,
    employeeId: officer.employeeId,
    name: officer.name,
    role: officer.role,
    wardAssigned: officer.wardAssigned,
    isUnrestricted,
    wards: isUnrestricted ? null : parsed,
  };
}

export function isWardAllowed(
  scope: OfficerWardScope,
  wardNo: string
): boolean {
  if (scope.isUnrestricted || !scope.wards) return true;
  const target = wardNo.trim().toLowerCase();
  return scope.wards.some((w) => w.toLowerCase() === target);
}
