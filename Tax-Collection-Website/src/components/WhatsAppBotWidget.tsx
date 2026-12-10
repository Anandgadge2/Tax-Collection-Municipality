"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence, useDragControls } from "framer-motion";
import {
  MessageCircle,
  Send,
  X,
  RefreshCw,
  CheckCheck,
  ReceiptText,
  AlertCircle,
  Radio,
  Minus,
  Maximize2,
  Printer,
  Globe,
  Loader2,
} from "lucide-react";
import InvoiceModal, { InvoiceModalData } from "./InvoiceModal";
import {
  BOT_LANGUAGES,
  BotLang,
  WHATSAPP_UI_TEXT,
  decodeAsciiUnicode,
  localizeLegacyBotText,
  localizeQuickReplyLabel,
} from "@/lib/whatsapp-i18n";

interface QuickReply {
  label: string;
  value: string;
}

interface WhatsAppInvoiceSummary {
  invoiceNumber: string;
  acknowledgementNumber: string;
  receiptNumber: string;
  transactionRef: string;
  amount: number;
  taxTitle: string;
  assessmentId: string;
}

interface ChatMsg {
  id: string;
  sender: "USER" | "BOT";
  text: string;
  isError?: boolean;
  createdAt?: string;
  metadata?: {
    quickReplies?: QuickReply[];
    i18n?: { en: string; hi: string; or: string };
    invoice?: WhatsAppInvoiceSummary;
    invoices?: WhatsAppInvoiceSummary[];
  };
}

interface WhatsAppBotWidgetProps {
  defaultPhone?: string;
  onPaymentSuccess?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideFloatingButton?: boolean;
  lang?: BotLang;
  onLangChange?: (lang: BotLang) => void;
  refreshTrigger?: number;
}

const DEFAULT_QUICK_REPLIES: QuickReply[] = [
  { label: "Hi / Sync Citizen Dues", value: "hi" },
  { label: "View Taxes & Dues", value: "view taxes" },
  { label: "View & Pay", value: "view and pay" },
  { label: "Paid Receipts & Invoices", value: "history" },
];

const STATUS_BADGE_MAP: Record<string, string> = {
  "[OVERDUE]": "bg-amber-100 text-amber-800 border border-amber-200",
  "[PENDING]": "bg-sky-100 text-sky-800 border border-sky-200",
  "[PAID]": "bg-emerald-100 text-emerald-800 border border-emerald-200",
  "[OPEN]": "bg-blue-100 text-blue-800 border border-blue-200",
  "[IN_REVIEW]": "bg-amber-100 text-amber-800 border border-amber-200",
  "[RESOLVED]": "bg-emerald-100 text-emerald-800 border border-emerald-200",
  "[CLOSED]": "bg-slate-200 text-slate-700 border border-slate-300",
};

function renderFormattedText(
  text: string,
  statusLabels?: Record<string, string>
) {
  const lines = text.split("\n");
  return lines.map((line, lineIdx) => {
    const parts = line.split(
      /(\*[^*]+\*|\[OVERDUE\]|\[PENDING\]|\[PAID\]|\[OPEN\]|\[IN_REVIEW\]|\[RESOLVED\]|\[CLOSED\])/g
    );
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
          if (STATUS_BADGE_MAP[part]) {
            const label =
              statusLabels?.[part] ?? part.slice(1, -1).replace("_", " ");
            return (
              <span
                key={pIdx}
                className={`mr-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${STATUS_BADGE_MAP[part]}`}
              >
                {label}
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
  lang: controlledLang,
  onLangChange,
  refreshTrigger = 0,
}: WhatsAppBotWidgetProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === "function" ? next(open) : next;
    if (onOpenChange) onOpenChange(resolved);
    else setInternalOpen(resolved);
  };
  const [phone, setPhone] = useState(defaultPhone);
  const activePhoneRef = useRef(phone);
  activePhoneRef.current = phone;
  const historyAbortRef = useRef<AbortController | null>(null);
  const prevDefaultPhoneRef = useRef(defaultPhone);

  useEffect(() => {
    if (defaultPhone && defaultPhone !== prevDefaultPhoneRef.current) {
      prevDefaultPhoneRef.current = defaultPhone;
      setPhone(defaultPhone);
    }
  }, [defaultPhone]);
  const [customPhoneMode, setCustomPhoneMode] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>(
    DEFAULT_QUICK_REPLIES
  );
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [internalLang, setInternalLang] = useState<BotLang>("en");
  const lang = controlledLang ?? internalLang;
  const setLang = (next: BotLang) => {
    if (onLangChange) onLangChange(next);
    else setInternalLang(next);
  };
  const ui = WHATSAPP_UI_TEXT[lang];
  const [loadingInv, setLoadingInv] = useState<string | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceModalData | null>(
    null
  );

  const handleViewReceipt = async (invoiceNumber: string) => {
    if (!invoiceNumber || !phone || loadingInv) return;
    setLoadingInv(invoiceNumber);
    try {
      const res = await fetch(
        `/api/whatsapp/receipt?invoiceNumber=${encodeURIComponent(
          invoiceNumber
        )}&phone=${encodeURIComponent(phone)}&format=json`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data?.invoice) {
        setActiveInvoice(data.invoice);
      }
    } finally {
      setLoadingInv(null);
    }
  };
  const [isDraggable, setIsDraggable] = useState(false);
  const [sizeMode, setSizeMode] = useState<"minimized" | "default">("default");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragConstraintsRef = useRef<HTMLDivElement | null>(null);
  const dragControls = useDragControls();

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const update = () => {
      setIsDraggable(mq.matches);
      if (!mq.matches) setSizeMode("default");
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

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
    if (
      !customPhoneMode &&
      citizens.length > 0 &&
      !citizens.some((c) => c.phone === phone)
    ) {
      setPhone(citizens[0].phone);
    }
  }, [citizens, phone, customPhoneMode]);

  const loadHistory = async (targetPhone: string) => {
    if (!targetPhone) return;
    historyAbortRef.current?.abort();
    const controller = new AbortController();
    historyAbortRef.current = controller;
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/whatsapp/chat?phone=${encodeURIComponent(targetPhone)}&_t=${Date.now()}`,
        { cache: "no-store", signal: controller.signal }
      );
      if (res.ok) {
        const data = await res.json();
        if (activePhoneRef.current !== targetPhone) return;
        const msgs: ChatMsg[] = data.messages || [];
        setMessages(msgs);
        const lastBot = [...msgs].reverse().find((m) => m.sender === "BOT");
        if (lastBot?.metadata?.quickReplies) {
          setQuickReplies(lastBot.metadata.quickReplies);
        } else {
          setQuickReplies(DEFAULT_QUICK_REPLIES);
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      // ignore initial history load error
    } finally {
      if (historyAbortRef.current === controller) {
        setRefreshing(false);
      }
    }
  };

  const handleRefreshSimulator = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([
        citizensQuery.refetch(),
        loadHistory(phone),
        new Promise((r) => setTimeout(r, 350)),
      ]);
      onPaymentSuccess?.();
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (open && phone) {
      setMessages([]);
      setQuickReplies(DEFAULT_QUICK_REPLIES);
      loadHistory(phone);
    }
  }, [open, phone]);

  useEffect(() => {
    if (open && phone && refreshTrigger > 0) {
      loadHistory(phone);
    }
  }, [refreshTrigger]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;
    const requestPhone = phone;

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
        body: JSON.stringify({ phone: requestPhone, message: trimmed, lang }),
      });

      const data = await res.json().catch(() => ({}));
      if (activePhoneRef.current !== requestPhone) return;

      if (res.ok) {
        if (
          data.lang === "en" ||
          data.lang === "hi" ||
          data.lang === "or"
        ) {
          setLang(data.lang);
        }
        const botMsg: ChatMsg = {
          id: `bot-${Date.now()}`,
          sender: "BOT",
          text: data.replyText,
          metadata: {
            quickReplies: data.quickReplies,
            i18n: data.i18n,
            invoice: data.invoice,
            invoices: data.invoices,
          },
        };
        setMessages((prev) => [...prev, botMsg]);
        if (data.quickReplies) setQuickReplies(data.quickReplies);
        if (onPaymentSuccess) {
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
              `Bot error (HTTP ${res.status}). Check database connectivity.`,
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

  const sizeClasses =
    isDraggable && sizeMode === "minimized"
      ? "h-[82vh] max-h-[620px] sm:h-auto sm:w-[340px]"
      : "h-[82vh] max-h-[620px] sm:h-[580px] sm:w-[400px]";

  return (
    <>
      {!hideFloatingButton && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setOpen((v) => !v)}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full bg-emerald-700 px-5 py-3.5 text-sm font-semibold text-white shadow-xl shadow-emerald-900/20 transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          <span>
            {open ? "Close Simulator" : "Citizen WhatsApp Simulator"}
          </span>
        </motion.button>
      )}

      <div
        ref={dragConstraintsRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-3 z-50"
      />

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Citizen WhatsApp Simulator"
            drag={isDraggable}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={dragConstraintsRef}
            dragElastic={0.05}
            dragMomentum={false}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className={`fixed inset-x-3 bottom-3 z-50 flex max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl transition-[width,height] duration-200 ease-out sm:inset-x-auto sm:bottom-5 sm:right-5 sm:max-w-none ${sizeClasses}`}
          >
            {/* Header */}
            <div className="bg-emerald-800 px-3.5 py-3 text-white sm:px-4">
              <div
                onPointerDown={(e) => {
                  if (isDraggable) dragControls.start(e);
                }}
                className={`flex items-center justify-between gap-2 ${isDraggable
                  ? "cursor-grab select-none active:cursor-grabbing"
                  : ""
                  }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-emerald-800 shadow-2xs">
                    WA
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h4 className="truncate text-sm font-semibold text-white">
                        {ui.title}
                      </h4>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] font-semibold text-white ring-1 ring-red-400/50">
                        <Radio className="h-2.5 w-2.5" aria-hidden="true" />
                        LIVE
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-emerald-100/90">
                      {ui.subtitle}
                    </p>
                  </div>
                </div>
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="flex shrink-0 items-center gap-0.5"
                >
                  <button
                    type="button"
                    onClick={handleRefreshSimulator}
                    disabled={refreshing}
                    title="Refresh Chat History"
                    aria-label="Refresh chat history"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-emerald-100 transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSizeMode((m) =>
                        m === "minimized" ? "default" : "minimized"
                      )
                    }
                    title={
                      sizeMode === "minimized"
                        ? "Restore Simulator"
                        : "Minimise Simulator"
                    }
                    aria-label={
                      sizeMode === "minimized"
                        ? "Restore WhatsApp simulator"
                        : "Minimise WhatsApp simulator"
                    }
                    className="hidden h-7 w-7 items-center justify-center rounded-lg text-emerald-100 transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex"
                  >
                    {sizeMode === "minimized" ? (
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    title="Close Simulator"
                    aria-label="Close WhatsApp simulator"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-emerald-100 transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Citizen Phone Switcher + Language Switcher */}
              {sizeMode !== "minimized" && (
                <div className="mt-2.5 space-y-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <label
                      htmlFor="wa-citizen-select"
                      className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-emerald-100"
                    >
                      {ui.citizenLabel}
                    </label>
                    {customPhoneMode ? (
                      <input
                        id="wa-citizen-select"
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={ui.customPlaceholder}
                        className="min-w-0 flex-1 rounded-lg bg-emerald-900 px-2.5 py-1.5 font-mono text-[11px] text-white placeholder-emerald-300 focus:outline-none focus:ring-1 focus:ring-white"
                      />
                    ) : (
                      <select
                        id="wa-citizen-select"
                        value={phone}
                        onChange={(e) => {
                          setMessages([]);
                          setQuickReplies(DEFAULT_QUICK_REPLIES);
                          setPhone(e.target.value);
                        }}
                        className="min-w-0 flex-1 truncate rounded-lg bg-emerald-900 px-2 py-1.5 text-[11px] text-white focus:outline-none focus:ring-1 focus:ring-white"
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
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setCustomPhoneMode((v) => !v);
                        setMessages([]);
                      }}
                      className="shrink-0 rounded-md bg-emerald-700 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-50 transition hover:bg-emerald-600"
                    >
                      {customPhoneMode ? ui.listBtn : ui.customBtn}
                    </button>
                  </div>

                  {/* Language Switcher: English (default) / Hindi / Odia */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-100">
                      <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {ui.languageLabel}:
                    </span>
                    <div
                      role="group"
                      aria-label="WhatsApp chat language"
                      className="inline-flex rounded-lg bg-emerald-900/90 p-0.5"
                    >
                      {BOT_LANGUAGES.map((item) => {
                        const active = lang === item.code;
                        return (
                          <button
                            key={item.code}
                            type="button"
                            onClick={() => setLang(item.code)}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                              active
                                ? "bg-white text-emerald-900 shadow-2xs"
                                : "text-emerald-100 hover:text-white"
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {sizeMode !== "minimized" && (
              <>
                {/* Messages */}
                <div
                  ref={scrollRef}
                  className="flex-1 space-y-3 overflow-y-auto bg-[#efeae2] p-3.5"
                >
                  {refreshing && messages.length === 0 ? (
                    <div aria-busy="true" aria-label="Loading chat history" className="space-y-3">
                      <div className="flex items-start">
                        <div className="skeleton-shimmer h-16 w-4/5 rounded-2xl rounded-tl-none" />
                      </div>
                      <div className="flex items-end justify-end">
                        <div className="skeleton-shimmer h-9 w-2/5 rounded-2xl rounded-tr-none" />
                      </div>
                      <div className="flex items-start">
                        <div className="skeleton-shimmer h-24 w-5/6 rounded-2xl rounded-tl-none" />
                      </div>
                    </div>
                  ) : (
                    messages.length === 0 && (
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-center text-xs text-slate-600 shadow-xs">
                        {ui.emptyState}
                      </div>
                    )
                  )}

                  {messages.map((m) => {
                    const displayText =
                      m.sender === "BOT"
                        ? m.metadata?.i18n?.[lang]
                          ? decodeAsciiUnicode(m.metadata.i18n[lang])
                          : localizeLegacyBotText(m.text, lang)
                        : m.text;
                    return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${m.sender === "USER" ? "items-end" : "items-start"
                        }`}
                    >
                      <div
                        className={`max-w-[86%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${m.sender === "USER"
                          ? "rounded-tr-none bg-[#d9fdd3] text-slate-900"
                          : m.isError
                            ? "rounded-tl-none border border-rose-200 bg-rose-50 text-rose-800"
                            : "rounded-tl-none bg-white text-slate-800"
                          }`}
                      >
                        {m.isError && (
                          <div className="mb-1 flex items-center gap-1 font-semibold text-rose-700">
                            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            {ui.botError}
                          </div>
                        )}
                        <div className="space-y-0.5">
                          {renderFormattedText(displayText, ui.statusBadges)}
                        </div>

                        {m.metadata?.invoice && (
                          <div className="mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-[11px]">
                            <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                              <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                              {ui.invoiceIssued}
                            </div>
                            <div className="mt-1 space-y-0.5 font-mono text-slate-800">
                              <div>INV: {m.metadata.invoice.invoiceNumber}</div>
                              <div>RCP: {m.metadata.invoice.receiptNumber}</div>
                              <div>
                                ACK: {m.metadata.invoice.acknowledgementNumber}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleViewReceipt(
                                  m.metadata!.invoice!.invoiceNumber
                                )
                              }
                              disabled={
                                loadingInv === m.metadata.invoice.invoiceNumber
                              }
                              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-2xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-60"
                            >
                              <Printer
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {loadingInv === m.metadata.invoice.invoiceNumber
                                  ? ui.openingReceipt
                                  : ui.viewPrintReceipt}
                              </span>
                            </button>
                          </div>
                        )}

                        {m.metadata?.invoices &&
                          m.metadata.invoices.length > 0 && (
                            <div className="mt-2.5 space-y-2">
                              {m.metadata.invoices.map((inv) => (
                                <div
                                  key={inv.invoiceNumber}
                                  className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-2.5 text-[11px]"
                                >
                                  <div className="flex items-center justify-between gap-2 font-semibold text-emerald-900">
                                    <span className="truncate">
                                      {inv.taxTitle}
                                    </span>
                                    <span className="shrink-0 font-mono text-[10px] text-emerald-700">
                                      {inv.invoiceNumber}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 font-mono text-[10px] text-slate-600">
                                    RCP: {inv.receiptNumber} • ACK:{" "}
                                    {inv.acknowledgementNumber}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleViewReceipt(inv.invoiceNumber)
                                    }
                                    disabled={loadingInv === inv.invoiceNumber}
                                    className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-60"
                                  >
                                    <Printer
                                      className="h-3.5 w-3.5 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {loadingInv === inv.invoiceNumber
                                        ? ui.openingReceipt
                                        : ui.viewPrintReceiptAlt}
                                    </span>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                        <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500">
                          <span>
                            {m.sender === "USER"
                              ? ui.citizenSender
                              : ui.botSender}
                          </span>
                          {m.sender === "USER" && (
                            <CheckCheck
                              className="h-3 w-3 text-sky-600"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                  })}

                  {loading && (
                    <div className="flex items-start">
                      <div className="rounded-2xl rounded-tl-none bg-white px-3.5 py-2 text-xs text-slate-500 shadow-xs">
                        {ui.typing}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Replies (wrapped per ui-ux-pro-max chip reflow guideline) */}
                {quickReplies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-slate-200 bg-slate-50 px-3 py-2">
                    {quickReplies.map((qr) => (
                      <button
                        key={qr.label}
                        type="button"
                        onClick={() => sendMessage(qr.value)}
                        disabled={loading}
                        className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
                      >
                        {localizeQuickReplyLabel(qr.value, qr.label, lang)}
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
                    aria-label="WhatsApp message input"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={ui.inputPlaceholder}
                    className="min-w-0 flex-1 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                  <button
                    type="submit"
                    aria-label="Send WhatsApp message"
                    disabled={loading || !input.trim()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <InvoiceModal
        invoice={activeInvoice}
        onClose={() => setActiveInvoice(null)}
      />
    </>
  );
}
