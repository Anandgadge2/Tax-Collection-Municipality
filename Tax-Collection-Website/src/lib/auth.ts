import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const AUTH_COOKIE_NAME = "civictax_officer_token";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || "civictax-dev-fallback-secret-2026";
  return new TextEncoder().encode(secret);
}

export interface OfficerJwtPayload {
  officerId: string;
  employeeId: string;
  email: string;
  name: string;
  role: string;
  wardAssigned: string | null;
}

export async function signOfficerToken(
  payload: OfficerJwtPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getJwtSecret());
}

export async function verifyOfficerToken(
  token: string
): Promise<OfficerJwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.officerId || !payload.email || !payload.role) return null;
    return {
      officerId: String(payload.officerId),
      employeeId: String(payload.employeeId ?? ""),
      email: String(payload.email),
      name: String(payload.name ?? ""),
      role: String(payload.role),
      wardAssigned: payload.wardAssigned ? String(payload.wardAssigned) : null,
    };
  } catch {
    return null;
  }
}

export async function getSessionOfficer(): Promise<OfficerJwtPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyOfficerToken(token);
}
