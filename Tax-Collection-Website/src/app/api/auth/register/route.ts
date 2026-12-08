import { NextResponse } from "next/server";

/**
 * Citizens do NOT have Web Portal access.
 * Citizen interactions occur exclusively via the WhatsApp Chatbot.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Public registration is disabled. This portal is restricted to Municipality Officers only. Citizens must use the WhatsApp Chatbot.",
    },
    { status: 403 }
  );
}
