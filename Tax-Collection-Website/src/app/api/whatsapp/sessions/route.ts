import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getSessionOfficer } from "@/lib/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "whatsapp:sessions",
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
  const sessionId = searchParams.get("sessionId");

  if (sessionId) {
    const session = await prisma.whatsAppSession.findUnique({
      where: { id: sessionId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          take: 100,
        },
      },
    });
    if (!session) {
      return NextResponse.json(
        { error: "Session not found." },
        { status: 404, headers }
      );
    }
    const citizen = await prisma.citizen.findUnique({
      where: { phone: session.phone },
      select: { id: true, citizenId: true, name: true, phone: true, wardNo: true },
    });
    return NextResponse.json({ session, citizen }, { headers });
  }

  const [sessions, citizens] = await Promise.all([
    prisma.whatsAppSession.findMany({
      orderBy: { updatedAt: "desc" },
      take: 40,
      include: {
        _count: { select: { messages: true } },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    }),
    prisma.citizen.findMany({
      select: { id: true, citizenId: true, name: true, phone: true, wardNo: true },
    }),
  ]);

  const citizenMap = new Map(citizens.map((c) => [c.phone, c]));

  const enriched = sessions.map((s) => ({
    id: s.id,
    phone: s.phone,
    step: s.step,
    updatedAt: s.updatedAt,
    messageCount: s._count.messages,
    lastMessage: s.messages[0] ?? null,
    citizen: citizenMap.get(s.phone) ?? null,
  }));

  return NextResponse.json({ sessions: enriched }, { headers });
}

export async function POST(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "whatsapp:officer-reply",
    { limit: 60, windowMs: 60_000 }
  );
  if (blockedResponse) return blockedResponse;

  const officer = await getSessionOfficer();
  if (!officer) {
    return NextResponse.json(
      { error: "Officer authentication required." },
      { status: 401, headers }
    );
  }

  try {
    const body = await req.json();
    const { sessionId, message } = body;

    if (!sessionId || !String(message || "").trim()) {
      return NextResponse.json(
        { error: "sessionId and message are required." },
        { status: 400, headers }
      );
    }

    const session = await prisma.whatsAppSession.findUnique({
      where: { id: String(sessionId) },
    });

    if (!session) {
      return NextResponse.json(
        { error: "WhatsApp session not found." },
        { status: 404, headers }
      );
    }

    const formatted =
      `*Officer Message (${officer.name})*\n` +
      String(message).trim().replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "");

    const created = await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        sender: "BOT",
        text: formatted,
        metadata: {
          quickReplies: [
            { label: "View Taxes & Dues", value: "view taxes" },
            { label: "Submit Enquiry", value: "enquiry" },
            { label: "Main Menu", value: "menu" },
          ],
        } as unknown as Prisma.InputJsonValue,
      },
    });

    await prisma.auditLog.create({
      data: {
        officerId: officer.officerId,
        actorType: "OFFICER",
        action: "WHATSAPP_OFFICER_REPLY",
        entityType: "WhatsAppSession",
        entityId: session.id,
        details: { phone: session.phone },
      },
    });

    return NextResponse.json({ success: true, message: created }, { headers });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to send officer message.";
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}
