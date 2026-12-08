"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MessageCircle,
  Search,
  CheckCircle2,
  Clock,
  Eye,
  Send,
  X,
  AlertCircle,
  Inbox,
  UserCheck,
  Filter,
} from "lucide-react";

interface EnquiryItem {
  id: string;
  enquiryCode: string;
  phone: string;
  category: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_REVIEW" | "RESOLVED" | "CLOSED";
  officerNotes: string | null;
  createdAt: string;
  updatedAt: string;
  citizen: {
    id: string;
    citizenId: string;
    name: string;
    phone: string;
    wardNo: string;
  } | null;
  resolvedByOfficer: {
    name: string;
    employeeId: string;
  } | null;
}

interface SessionSummary {
  id: string;
  phone: string;
  step: string;
  updatedAt: string;
  messageCount: number;
  lastMessage: {
    sender: "USER" | "BOT";
    text: string;
    createdAt: string;
  } | null;
  citizen: {
    id: string;
    citizenId: string;
    name: string;
    phone: string;
    wardNo: string;
  } | null;
}

interface SessionTranscriptResponse {
  session: {
    id: string;
    phone: string;
    step: string;
    messages: {
      id: string;
      sender: "USER" | "BOT";
      text: string;
      createdAt: string;
    }[];
  };
  citizen: {
    name: string;
    citizenId: string;
    wardNo: string;
  } | null;
}

interface WhatsAppInboxTabProps {
  onOpenSimulator?: () => void;
}

const ENQUIRY_STATUS_STYLE: Record<EnquiryItem["status"], string> = {
  OPEN: "border-blue-200 bg-blue-50 text-blue-800",
  IN_REVIEW: "border-amber-200 bg-amber-50 text-amber-800",
  RESOLVED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  CLOSED: "border-slate-300 bg-slate-100 text-slate-700",
};

const BOT_STATE_META: Record<
  string,
  { label: string; style: string; dot: string }
> = {
  IDLE: {
    label: "Idle",
    style: "border-slate-200 bg-slate-100 text-slate-700",
    dot: "bg-slate-400",
  },
  MENU: {
    label: "Main Menu",
    style: "border-blue-200 bg-blue-50 text-blue-800",
    dot: "bg-blue-600",
  },
  SELECT_TAX: {
    label: "Selecting Tax",
    style: "border-sky-200 bg-sky-50 text-sky-800",
    dot: "bg-sky-600",
  },
  CONFIRM_PAY: {
    label: "Confirming Pay",
    style: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-600",
  },
  COMPLETED: {
    label: "Payment Done",
    style: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-600",
  },
  SELECT_ENQUIRY_CATEGORY: {
    label: "Enquiry Topic",
    style: "border-violet-200 bg-violet-50 text-violet-800",
    dot: "bg-violet-600",
  },
  ENQUIRY_INPUT: {
    label: "Writing Enquiry",
    style: "border-violet-200 bg-violet-50 text-violet-800",
    dot: "bg-violet-600",
  },
  UNLINKED: {
    label: "Unregistered",
    style: "border-rose-200 bg-rose-50 text-rose-800",
    dot: "bg-rose-600",
  },
};

function getBotStateMeta(step: string) {
  return (
    BOT_STATE_META[step] ?? {
      label: step.replace(/_/g, " "),
      style: "border-slate-200 bg-slate-100 text-slate-700",
      dot: "bg-slate-500",
    }
  );
}

function formatLastMessagePreview(text: string): string {
  return text
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\s*\n+\s*/g, " • ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export default function WhatsAppInboxTab({
  onOpenSimulator,
}: WhatsAppInboxTabProps) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  // Manage Enquiry Modal State
  const [editingEnquiry, setEditingEnquiry] = useState<EnquiryItem | null>(
    null
  );
  const [nextStatus, setNextStatus] =
    useState<EnquiryItem["status"]>("IN_REVIEW");
  const [officerNotes, setOfficerNotes] = useState("");
  const [notifyWhatsApp, setNotifyWhatsApp] = useState(true);
  const [enquiryError, setEnquiryError] = useState("");

  // Session Transcript Drawer State
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const enquiriesQuery = useQuery({
    queryKey: ["enquiries", statusFilter, search],
    queryFn: async () => {
      const params = new URLSearchParams({
        status: statusFilter,
        search,
      });
      const res = await fetch(`/api/enquiries?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load citizen enquiries");
      return (await res.json()) as {
        enquiries: EnquiryItem[];
        counts: {
          OPEN: number;
          IN_REVIEW: number;
          RESOLVED: number;
          CLOSED: number;
        };
      };
    },
    refetchInterval: 4000,
  });

  const sessionsQuery = useQuery({
    queryKey: ["whatsapp-sessions"],
    queryFn: async () => {
      const res = await fetch("/api/whatsapp/sessions");
      if (!res.ok) throw new Error("Failed to load WhatsApp sessions");
      return (await res.json()) as { sessions: SessionSummary[] };
    },
    refetchInterval: 4000,
  });

  const transcriptQuery = useQuery({
    queryKey: ["whatsapp-session-detail", activeSessionId],
    queryFn: async () => {
      const res = await fetch(
        `/api/whatsapp/sessions?sessionId=${encodeURIComponent(
          activeSessionId!
        )}`
      );
      if (!res.ok) throw new Error("Failed to load transcript");
      return (await res.json()) as SessionTranscriptResponse;
    },
    enabled: Boolean(activeSessionId),
    refetchInterval: activeSessionId ? 3000 : false,
  });

  const updateEnquiryMutation = useMutation({
    mutationFn: async () => {
      if (!editingEnquiry) return;
      const res = await fetch(`/api/enquiries/${editingEnquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          officerNotes,
          notifyWhatsApp,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      return data;
    },
    onSuccess: () => {
      setEditingEnquiry(null);
      setEnquiryError("");
      queryClient.invalidateQueries({ queryKey: ["enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["whatsapp-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: (err) => {
      setEnquiryError(
        err instanceof Error ? err.message : "Failed to update enquiry"
      );
    },
  });

  const sendOfficerReplyMutation = useMutation({
    mutationFn: async () => {
      if (!activeSessionId || !replyText.trim()) return;
      const res = await fetch("/api/whatsapp/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId,
          message: replyText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send message");
      return data;
    },
    onSuccess: () => {
      setReplyText("");
      queryClient.invalidateQueries({
        queryKey: ["whatsapp-session-detail", activeSessionId],
      });
      queryClient.invalidateQueries({ queryKey: ["whatsapp-sessions"] });
    },
  });

  const openManageEnquiry = (enq: EnquiryItem) => {
    setEditingEnquiry(enq);
    setNextStatus(enq.status === "OPEN" ? "IN_REVIEW" : enq.status);
    setOfficerNotes(enq.officerNotes || "");
    setNotifyWhatsApp(true);
    setEnquiryError("");
  };

  const counts = enquiriesQuery.data?.counts ?? {
    OPEN: 0,
    IN_REVIEW: 0,
    RESOLVED: 0,
    CLOSED: 0,
  };
  const enquiries = enquiriesQuery.data?.enquiries ?? [];
  const sessions = sessionsQuery.data?.sessions ?? [];

  return (
    <div className="space-y-6">
      {/* Header & Simulator Shortcut */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            WhatsApp Citizen Sessions &amp; Enquiry Desk
          </h2>
          <p className="text-xs text-slate-600">
            All enquiries, sessions, and tax payments originate from citizens on
            WhatsApp. Officers review, update statuses, and respond here.
          </p>
        </div>

        {onOpenSimulator && (
          <button
            type="button"
            onClick={onOpenSimulator}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Citizen Simulator</span>
          </button>
        )}
      </div>

      {/* Status Summary Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
          <div className="text-[11px] font-semibold text-blue-800">
            Open Enquiries
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-blue-950 tabular-nums">
            {counts.OPEN}
          </div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
          <div className="text-[11px] font-semibold text-amber-800">
            In Officer Review
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-amber-950 tabular-nums">
            {counts.IN_REVIEW}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <div className="text-[11px] font-semibold text-emerald-800">
            Resolved Tickets
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-emerald-950 tabular-nums">
            {counts.RESOLVED + counts.CLOSED}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="text-[11px] font-semibold text-slate-600">
            WhatsApp Sessions
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {sessions.length}
          </div>
        </div>
      </div>

      {/* Citizen Enquiries Queue */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Inbox className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900">
              Incoming Citizen Enquiries (WhatsApp)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Search citizen enquiries"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ENQ code, phone, text..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div className="relative flex items-center">
              <Filter
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                aria-label="Filter enquiries by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-7 text-xs font-semibold text-slate-700 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                <option value="ALL">All Active</option>
                <option value="OPEN">Open</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed Archive</option>
              </select>
            </div>
          </div>
        </div>

        {enquiries.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-600">
            No citizen enquiries match your filter. Use the{" "}
            <strong>Citizen WhatsApp Simulator</strong> to submit an enquiry.
          </div>
        ) : (
          <div className="space-y-3">
            {enquiries.map((enq) => (
              <div
                key={enq.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition hover:bg-white sm:flex-row sm:items-start"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {enq.enquiryCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        ENQUIRY_STATUS_STYLE[enq.status]
                      }`}
                    >
                      {enq.status === "RESOLVED" || enq.status === "CLOSED" ? (
                        <CheckCircle2
                          className="h-3 w-3"
                          aria-hidden="true"
                        />
                      ) : (
                        <Clock className="h-3 w-3" aria-hidden="true" />
                      )}
                      {enq.status.replace("_", " ")}
                    </span>
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      {enq.category.replace("_", " ")}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-slate-900">
                    {enq.subject}
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-700">
                    {enq.message}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-600">
                    <span>
                      <strong>Citizen:</strong>{" "}
                      {enq.citizen ? (
                        <>
                          {enq.citizen.name} ({enq.citizen.wardNo})
                        </>
                      ) : (
                        "Unlinked Citizen"
                      )}
                    </span>
                    <span className="font-mono text-emerald-700">
                      {enq.phone}
                    </span>
                    <span>
                      Received {new Date(enq.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {enq.officerNotes && (
                    <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950">
                      <span className="font-semibold">Officer Note: </span>
                      {enq.officerNotes}
                      {enq.resolvedByOfficer && (
                        <span className="ml-2 font-mono text-[10px] text-emerald-800">
                          — {enq.resolvedByOfficer.name} (
                          {enq.resolvedByOfficer.employeeId})
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openManageEnquiry(enq)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  >
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Process / Update</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active WhatsApp Sessions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle
              className="h-4 w-4 text-emerald-700"
              aria-hidden="true"
            />
            <h3 className="text-sm font-bold text-slate-900">
              Live Citizen WhatsApp Sessions
            </h3>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700 tabular-nums">
              {sessions.length}
            </span>
          </div>
          <span className="text-xs text-slate-500">
            Click View Chat to inspect history &amp; send officer updates
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-600">
            No active WhatsApp sessions recorded yet.
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="space-y-3 md:hidden">
              {sessions.map((s) => {
                const stateMeta = getBotStateMeta(s.step);
                const preview = s.lastMessage?.text
                  ? formatLastMessagePreview(s.lastMessage.text)
                  : "";
                return (
                  <div
                    key={s.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-bold text-slate-900">
                          {s.citizen ? s.citizen.name : "Unregistered Citizen"}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-emerald-700">
                          {s.phone}
                          {s.citizen ? ` • ${s.citizen.wardNo}` : ""}
                        </div>
                      </div>
                      <span
                        title={`Bot State: ${s.step}`}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${stateMeta.style}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full ${stateMeta.dot}`}
                        />
                        {stateMeta.label}
                      </span>
                    </div>

                    <div className="mt-2.5 rounded-lg border border-slate-200/80 bg-white p-2.5">
                      {preview ? (
                        <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-700">
                          <span
                            className={`mr-1.5 inline-block rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                              s.lastMessage?.sender === "BOT"
                                ? "bg-emerald-50 text-emerald-800"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {s.lastMessage?.sender === "BOT" ? "Bot" : "Citizen"}
                          </span>
                          {preview}
                        </p>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          No messages yet
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
                        {s.messageCount} messages
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveSessionId(s.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Chat</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop & Tablet Table (md+) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-y border-slate-200 bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-3.5 py-2.5 font-bold">
                      Citizen &amp; Phone
                    </th>
                    <th className="px-3.5 py-2.5 font-bold">Bot State</th>
                    <th className="px-3.5 py-2.5 font-bold">Messages</th>
                    <th className="px-3.5 py-2.5 font-bold">Last Message</th>
                    <th className="px-3.5 py-2.5 text-right font-bold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sessions.map((s) => {
                    const stateMeta = getBotStateMeta(s.step);
                    const preview = s.lastMessage?.text
                      ? formatLastMessagePreview(s.lastMessage.text)
                      : "";
                    return (
                      <tr key={s.id} className="align-top hover:bg-slate-50/80">
                        <td className="px-3.5 py-3">
                          <div className="font-semibold text-slate-900">
                            {s.citizen
                              ? s.citizen.name
                              : "Unregistered Citizen"}
                          </div>
                          <div className="font-mono text-[11px] text-emerald-700">
                            {s.phone}
                            {s.citizen ? ` • ${s.citizen.wardNo}` : ""}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <span
                            title={`Raw Bot State: ${s.step}`}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${stateMeta.style}`}
                          >
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${stateMeta.dot}`}
                            />
                            {stateMeta.label}
                          </span>
                          <div className="mt-1 font-mono text-[10px] text-slate-500">
                            {s.step}
                          </div>
                        </td>
                        <td className="px-3.5 py-3 font-mono font-semibold text-slate-800 tabular-nums">
                          {s.messageCount}
                        </td>
                        <td className="max-w-sm px-3.5 py-3">
                          {preview ? (
                            <p
                              title={preview}
                              className="line-clamp-2 text-[11px] leading-relaxed text-slate-700"
                            >
                              <span
                                className={`mr-1.5 inline-block rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                  s.lastMessage?.sender === "BOT"
                                    ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                                    : "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
                                }`}
                              >
                                {s.lastMessage?.sender === "BOT"
                                  ? "Bot"
                                  : "Citizen"}
                              </span>
                              {preview}
                            </p>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setActiveSessionId(s.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>View Chat</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Process / Update Enquiry Modal */}
      {editingEnquiry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setEditingEnquiry(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="manage-enquiry-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3
                  id="manage-enquiry-title"
                  className="text-base font-bold text-slate-900"
                >
                  Process Enquiry {editingEnquiry.enquiryCode}
                </h3>
                <p className="text-xs text-slate-600">
                  From {editingEnquiry.citizen?.name || "Citizen"} (
                  {editingEnquiry.phone})
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setEditingEnquiry(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateEnquiryMutation.mutate();
              }}
              className="space-y-4 p-6"
            >
              {enquiryError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{enquiryError}</span>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                <div className="font-bold text-slate-900">
                  {editingEnquiry.subject}
                </div>
                <p className="mt-1 leading-relaxed">{editingEnquiry.message}</p>
              </div>

              <div>
                <label
                  htmlFor="enquiry-status-select"
                  className="mb-1.5 block text-xs font-semibold text-slate-800"
                >
                  Update Status
                </label>
                <select
                  id="enquiry-status-select"
                  value={nextStatus}
                  onChange={(e) =>
                    setNextStatus(e.target.value as EnquiryItem["status"])
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_REVIEW">IN REVIEW</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="enquiry-officer-notes"
                  className="mb-1.5 block text-xs font-semibold text-slate-800"
                >
                  Officer Action / Resolution Note
                </label>
                <textarea
                  id="enquiry-officer-notes"
                  rows={3}
                  value={officerNotes}
                  onChange={(e) => setOfficerNotes(e.target.value)}
                  placeholder="Enter verification outcome, penalty waiver note, or instructions..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={notifyWhatsApp}
                  onChange={(e) => setNotifyWhatsApp(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span>
                  Push status update &amp; note to citizen&apos;s WhatsApp chat
                </span>
              </label>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingEnquiry(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateEnquiryMutation.isPending}
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-50"
                >
                  {updateEnquiryMutation.isPending
                    ? "Saving Update..."
                    : "Save & Update Status"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Session Transcript & Officer Reply Modal */}
      {activeSessionId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setActiveSessionId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="WhatsApp session transcript"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-emerald-800 px-5 py-3.5 text-white">
              <div>
                <h3 className="text-sm font-bold">
                  {transcriptQuery.data?.citizen?.name || "Citizen Session"} (
                  {transcriptQuery.data?.session.phone || "..."})
                </h3>
                <p className="text-[11px] text-emerald-100">
                  Step: {transcriptQuery.data?.session.step || "..."}
                  {transcriptQuery.data?.citizen
                    ? ` • ${transcriptQuery.data.citizen.wardNo}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close transcript"
                onClick={() => setActiveSessionId(null)}
                className="rounded-lg p-1.5 text-emerald-100 hover:bg-emerald-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto bg-[#efeae2] p-4">
              {transcriptQuery.isLoading ? (
                <div className="text-center text-xs text-slate-600">
                  Loading WhatsApp transcript...
                </div>
              ) : (
                transcriptQuery.data?.session.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      m.sender === "USER" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-xs ${
                        m.sender === "USER"
                          ? "rounded-tr-none bg-[#d9fdd3] text-slate-900"
                          : "rounded-tl-none bg-white text-slate-800"
                      }`}
                    >
                      <div>{m.text}</div>
                      <div className="mt-1 text-right text-[10px] text-slate-500">
                        {m.sender === "USER" ? "Citizen" : "Bot / Officer"} •{" "}
                        {new Date(m.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendOfficerReplyMutation.mutate();
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
            >
              <input
                type="text"
                aria-label="Send officer reply to WhatsApp session"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Send an official officer update to this citizen..."
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
              <button
                type="submit"
                disabled={
                  sendOfficerReplyMutation.isPending || !replyText.trim()
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
