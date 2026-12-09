import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handleWhatsAppMessage, normalizePhone } from "@/lib/whatsapp-bot";

export async function GET(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(
    req,
    "whatsapp:history",
    { limit: 60, windowMs: 60_000 }
  );
  if (blockedResponse) return blockedResponse;

  const { searchParams } = new URL(req.url);
  const rawPhone = searchParams.get("phone");

  if (!rawPhone) {
    return NextResponse.json(
      { error: "phone query parameter is required." },
      { status: 400, headers }
    );
  }

  try {
    const phone = normalizePhone(rawPhone);
    const session = await prisma.whatsAppSession.findUnique({
      where: { phone },
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 50,
        },
      },
    });

    const latestMessages = session?.messages
      ? [...session.messages].reverse()
      : [];

    return NextResponse.json(
      {
        phone,
        step: session?.step ?? "IDLE",
        messages: latestMessages,
      },
      {
        headers: {
          ...headers,
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Database error";
    console.error("WhatsApp GET history error:", err);
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}

export async function POST(req: Request) {
  const { blockedResponse, headers } = enforceRateLimit(req, "whatsapp:chat", {
    limit: 60,
    windowMs: 60_000,
  });
  if (blockedResponse) return blockedResponse;

  try {
    const body = await req.json();
    const { phone, message, lang } = body;

    if (!phone || !message) {
      return NextResponse.json(
        { error: "phone and message are required." },
        { status: 400, headers }
      );
    }

    const safeLang =
      lang === "hi" || lang === "or" || lang === "en" ? lang : "en";
    const result = await handleWhatsAppMessage(
      String(phone),
      String(message),
      safeLang
    );
    return NextResponse.json(result, { headers });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to process WhatsApp message.";
    console.error("WhatsApp chat error:", err);
    return NextResponse.json({ error: msg }, { status: 500, headers });
  }
}
