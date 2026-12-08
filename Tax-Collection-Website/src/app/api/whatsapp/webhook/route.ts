import { NextResponse } from "next/server";
import { handleWhatsAppMessage } from "@/lib/whatsapp-bot";

/**
 * Citizen WhatsApp Simulator / Webhook Endpoint (POST)
 * Processes incoming citizen tax & enquiry messages locally without Meta Graph API credentials.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const entry = body?.entry?.[0];
    const change = entry?.changes?.[0]?.value;
    const message = change?.messages?.[0];

    const fromPhone = (message?.from ?? body?.phone) as string | undefined;
    const text =
      message?.text?.body ||
      message?.interactive?.button_reply?.id ||
      message?.interactive?.list_reply?.id ||
      body?.message;

    if (!fromPhone || !text) {
      return NextResponse.json({ status: "ignored" });
    }

    const result = await handleWhatsAppMessage(String(fromPhone), String(text));
    return NextResponse.json({ status: "processed", result });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
