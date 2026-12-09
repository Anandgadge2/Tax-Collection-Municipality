"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Printer,
  X,
  ShieldCheck,
  MessageCircle,
  Landmark,
} from "lucide-react";

export interface InvoiceModalData {
  citizenName: string;
  citizenId: string;
  citizenPhone: string;
  parcelOrShopNo: string;
  wardNo: string;
  assessmentId: string;
  taxTitle: string;
  category: string;
  location: string;
  financialYear: string;
  baseAmount: number;
  penaltyAmount: number;
  totalAmount: number;
  channel: string;
  transactionRef: string;
  invoiceNumber: string;
  acknowledgementNumber: string;
  receiptNumber: string;
  paidAt: string;
}

interface InvoiceModalProps {
  invoice: InvoiceModalData | null;
  onClose: () => void;
}

export default function InvoiceModal({ invoice, onClose }: InvoiceModalProps) {
  return (
    <AnimatePresence>
      {invoice && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-4"
          onClick={onClose}
        >
          <motion.div
            id="printable-invoice-card"
            initial={{ scale: 0.94, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ type: "spring", damping: 24, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6"
          >
            {/* Top Department Header + Close Button (never overlaps) */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 sm:text-[11px]">
                Municipal Revenue Department • CivicTax Official Ledger
              </p>
              <button
                onClick={onClose}
                className="no-print shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close invoice"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Title Block */}
            <div className="mt-4 flex items-start gap-3 border-b border-slate-200 pb-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 sm:h-11 sm:w-11">
                <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                  Official Municipal Invoice, Receipt & Acknowledgement
                </p>
                <h3 className="mt-0.5 text-base font-bold leading-snug text-slate-900 sm:text-lg">
                  {invoice.taxTitle}
                </h3>
              </div>
            </div>

            {/* Metadata Grid: 1 col on narrow phones, 2 cols on sm+ */}
            <div className="mt-4 grid grid-cols-1 gap-3.5 rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-xs sm:grid-cols-2 sm:text-sm">
              <div>
                <p className="text-[11px] font-medium text-slate-500">
                  Invoice Number
                </p>
                <p className="mt-0.5 font-mono font-semibold text-emerald-700">
                  {invoice.invoiceNumber}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">
                  Acknowledgement ID
                </p>
                <p className="mt-0.5 font-mono font-semibold text-sky-700">
                  {invoice.acknowledgementNumber}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">
                  Receipt Number
                </p>
                <p className="mt-0.5 font-mono font-semibold text-amber-700">
                  {invoice.receiptNumber}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">
                  Payment Channel
                </p>
                <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  {invoice.channel === "WHATSAPP" ? (
                    <MessageCircle className="h-3 w-3 shrink-0" />
                  ) : (
                    <Landmark className="h-3 w-3 shrink-0" />
                  )}
                  {invoice.channel}
                </span>
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">
                  Citizen Name & Phone
                </p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {invoice.citizenName}
                </p>
                <p className="font-mono text-xs text-slate-500">
                  {invoice.citizenPhone}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">
                  Property / Shop Unit
                </p>
                <p className="mt-0.5 font-mono text-slate-800">
                  {invoice.parcelOrShopNo} ({invoice.wardNo})
                </p>
                <p className="font-mono text-xs text-slate-500">
                  {invoice.assessmentId}
                </p>
              </div>
            </div>

            {/* Amount Breakdown */}
            <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-xs sm:text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Base Tax ({invoice.financialYear})</span>
                <span className="font-mono font-medium text-slate-800">
                  ₹{invoice.baseAmount.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Late Penalty</span>
                <span className="font-mono font-medium text-slate-800">
                  ₹{invoice.penaltyAmount.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-slate-900 sm:text-base">
                <span>Total Paid</span>
                <span className="font-mono text-emerald-600">
                  ₹{invoice.totalAmount.toLocaleString("en-IN")}
                </span>
              </div>
              <p className="break-all pt-1 text-[11px] text-slate-500">
                Transaction Ref:{" "}
                <span className="font-mono text-slate-700">
                  {invoice.transactionRef}
                </span>{" "}
                • Issued {new Date(invoice.paidAt).toLocaleString()}
              </p>
            </div>

            {/* Footer */}
            <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Immutable Municipal Audit Snapshot</span>
              </div>
              <button
                onClick={() => window.print()}
                className="no-print inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 sm:w-auto sm:text-sm"
              >
                <Printer className="h-4 w-4" />
                Print / Save PDF
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
