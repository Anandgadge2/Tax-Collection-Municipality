"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageCircle,
  Send,
  X,
  RefreshCw,
  CheckCheck,
  ReceiptText,
  AlertCircle,
} from "lucide-react";

interface QuickReply {
  label: string;
  value: string;
}

interface ChatMsg {
  id: string;
  sender: "USER" | "BOT";
  text: string;
  isError?: boolean;
  createdAt?: string;
  metadata?: {
    quickReplies?: QuickReply[];
    invoice?: {
      invoiceNumber: string;
      acknowledgementNumber: string;
      receiptNumber: string;
      transactionRef: string;
      amount: number;
      taxTitle: string;
      assessmentId: string;
    };
  };
}

interface WhatsAppBotWidgetProps {
  defaultPhone?: string;
  onPaymentSuccess?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideFloatingButton?: boolean;
}

const DEFAULT_QUICK_REPLIES: QuickReply[] = [
  { label: "Hi / Sync Citizen Dues", value: "hi" },
  { label: "View Taxes & Dues", value: "view taxes" },
  { label: "View & Pay", value: "view and pay" },
];

function renderFormattedText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*[^*]+\*|\[OVERDUE\]|\[PENDING\]|\[PAID\])/g);
    return (
      <div
        key={lineIdx}
        className={line.trim() === "" ? "h-2" : "leading-relaxed"}
      >
        {parts.map((part, pIdx) => {
          if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
            return (
              <strong key={pIdx} className="font-semibold text-slate-900">
                {part.slice(1, -1)}
              </strong>
            );
          }
          if (part === "[OVERDUE]") {
            return (
              <span
                key={pIdx}
                className="ml-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800"
              >
                OVERDUE
              </span>
            );
          }
          if (part === "[PENDING]") {
            return (
              <span
                key={pIdx}
                className="ml-1 inline-block rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800"
              >
                PENDING
              </span>
            );
          }
          if (part === "[PAID]") {
            return (
              <span
                key={pIdx}
                className="mr-1 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800"
              >
                PAID
              </span>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </div>
    );
  });
}

export default function WhatsAppBotWidget({
  defaultPhone = "+919876543210",
  onPaymentSuccess,
  open: controlledOpen,
  onOpenChange,
  hideFloatingButton = false,
}: WhatsAppBotWidgetProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === "function" ? next(open) : next;
    if (onOpenChange) onOpenChange(resolved);
    else setInternalOpen(resolved);
  };
  const [phone, setPhone] = useState(defaultPhone);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>(
    DEFAULT_QUICK_REPLIES
  );
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const citizensQuery = useQuery({
    queryKey: ["citizens"],
    queryFn: async () => {
      const res = await fetch("/api/citizens");
      if (!res.ok) return [];
      const data = await res.json();
      return (data.citizens || []) as {
        id: string;
        citizenId: string;
        name: string;
        phone: string;
        wardNo: string;
      }[];
    },
    refetchInterval: open ? 4000 : false,
  });

  const citizens = citizensQuery.data ?? [];

  useEffect(() => {
    if (citizens.length > 0 && !citizens.some((c) => c.phone === phone)) {
      setPhone(citizens[0].phone);
    }
  }, [citizens, phone]);

  const loadHistory = async (targetPhone: string) => {
    if (!targetPhone) return;
    try {
      const res = await fetch(
        `/api/whatsapp/chat?phone=${encodeURIComponent(targetPhone)}`
      );
      if (res.ok) {
        const data = await res.json();
        const msgs: ChatMsg[] = data.messages || [];
        setMessages(msgs);
        const lastBot = [...msgs].reverse().find((m) => m.sender === "BOT");
        if (lastBot?.metadata?.quickReplies) {
          setQuickReplies(lastBot.metadata.quickReplies);
        } else {
          setQuickReplies(DEFAULT_QUICK_REPLIES);
        }
      }
    } catch {
      // ignore initial history load error
    }
  };

  useEffect(() => {
    if (open && phone) {
      loadHistory(phone);
    }
  }, [open, phone]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setInput("");
    setLoading(true);

    const optimisticUser: ChatMsg = {
      id: `local-${Date.now()}`,
      sender: "USER",
      text: trimmed,
    };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await fetch("/api/whatsapp/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message: trimmed }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        const botMsg: ChatMsg = {
          id: `bot-${Date.now()}`,
          sender: "BOT",
          text: data.replyText,
          metadata: {
            quickReplies: data.quickReplies,
            invoice: data.invoice,
          },
        };
        setMessages((prev) => [...prev, botMsg]);
        if (data.quickReplies) setQuickReplies(data.quickReplies);
        if (data.invoice && onPaymentSuccess) {
          onPaymentSuccess();
        }
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: "BOT",
            isError: true,
            text:
              data?.error ||
              `Bot error (HTTP ${res.status}). Make sure you ran: npx.cmd prisma db push && npm.cmd run db:seed`,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: "BOT",
          isError: true,
          text: "Network error reaching /api/whatsapp/chat. Ensure the Next.js server is running.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!hideFloatingButton && (
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setOpen((v) => !v)}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full bg-emerald-600 px-5 py-3.5 font-semibold text-white shadow-xl shadow-emerald-600/25 transition hover:bg-emerald-700"
        >
          <MessageCircle className="h-5 w-5" />
          <span>
            {open ? "Close Citizen Bot" : "Citizen WhatsApp Simulator"}
          </span>
        </motion.button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 320 }}
            className="fixed inset-x-3 bottom-3 z-50 flex h-[80vh] max-h-[600px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[560px] sm:w-[390px]"
          >
            {/* Header */}
            <div className="bg-emerald-700 px-4 py-3 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-emerald-700">
                    WA
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white">
                      Citizen WhatsApp Channel
                    </h4>
                    <p className="text-[11px] text-emerald-100">
                      Citizens pay here • Portal updates live
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => sendMessage("hi")}
                    title="Sync Citizen"
                    className="rounded-lg p-1.5 text-emerald-100 hover:bg-emerald-600"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setOpen(false)}
                    className="rounded-lg p-1.5 text-emerald-100 hover:bg-emerald-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Citizen Phone Switcher */}
              <div className="mt-2.5 flex items-center gap-1.5">
                <span className="text-[10px] font-medium text-emerald-100">
                  Citizen Phone:
                </span>
                <select
                  value={phone}
                  onChange={(e) => {
                    setMessages([]);
                    setQuickReplies(DEFAULT_QUICK_REPLIES);
                    setPhone(e.target.value);
                  }}
                  className="flex-1 rounded-lg bg-emerald-800 px-2 py-1 text-[11px] text-white focus:outline-none"
                >
                  {citizens.length === 0 ? (
                    <option value={phone}>{phone}</option>
                  ) : (
                    citizens.map((c) => (
                      <option key={c.id} value={c.phone}>
                        {c.phone} ({c.name})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 space-y-3 overflow-y-auto bg-[#efeae2] p-3.5"
            >
              {messages.length === 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-center text-xs text-slate-600 shadow-xs">
                  Tap <strong>Hi / Sync Citizen Dues</strong> below to fetch
                  Property & Shop Rent dues from PostgreSQL.
                </div>
              )}

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.sender === "USER" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                      m.sender === "USER"
                        ? "rounded-tr-none bg-[#d9fdd3] text-slate-900"
                        : m.isError
                        ? "rounded-tl-none border border-rose-200 bg-rose-50 text-rose-800"
                        : "rounded-tl-none bg-white text-slate-800"
                    }`}
                  >
                    {m.isError && (
                      <div className="mb-1 flex items-center gap-1 font-semibold text-rose-700">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Bot Error
                      </div>
                    )}
                    <div className="space-y-0.5">
                      {renderFormattedText(m.text)}
                    </div>

                    {m.metadata?.invoice && (
                      <div className="mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-[11px]">
                        <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                          <ReceiptText className="h-3.5 w-3.5" />
                          Invoice, Receipt & ACK Issued
                        </div>
                        <div className="mt-1 space-y-0.5 font-mono text-slate-800">
                          <div>INV: {m.metadata.invoice.invoiceNumber}</div>
                          <div>RCP: {m.metadata.invoice.receiptNumber}</div>
                          <div>
                            ACK: {m.metadata.invoice.acknowledgementNumber}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500">
                      <span>{m.sender === "USER" ? "Citizen" : "Bot"}</span>
                      {m.sender === "USER" && (
                        <CheckCheck className="h-3 w-3 text-sky-600" />
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-tl-none bg-white px-3.5 py-2 text-xs text-slate-500 shadow-xs">
                    Typing...
                  </div>
                </div>
              )}
            </div>

            {/* Quick Replies */}
            {quickReplies.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-slate-200 bg-slate-50 px-3 py-2">
                {quickReplies.map((qr) => (
                  <button
                    key={qr.label}
                    onClick={() => sendMessage(qr.value)}
                    disabled={loading}
                    className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                  >
                    {qr.label}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type 'view taxes', 'pay 1', 'confirm pay'..."
                className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
