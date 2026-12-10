"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X, AlertCircle, Loader2 } from "lucide-react";
import { TaxRecordItem } from "../types";

interface EditTaxModalProps {
  tax: TaxRecordItem | null;
  onClose: () => void;
}

export default function EditTaxModal({ tax, onClose }: EditTaxModalProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(tax?.title || "");
  const [status, setStatus] = useState<"PENDING" | "OVERDUE">(
    tax?.status === "OVERDUE" ? "OVERDUE" : "PENDING"
  );
  const [baseAmount, setBaseAmount] = useState(String(tax?.baseAmount ?? 0));
  const [penaltyAmount, setPenaltyAmount] = useState(
    String(tax?.penaltyAmount ?? 0)
  );
  const [rebateAmount, setRebateAmount] = useState(
    String(tax?.rebateAmount ?? 0)
  );
  const [error, setError] = useState("");

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!tax) return;
      const res = await fetch(`/api/taxes/${tax.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          status,
          baseAmount: Number(baseAmount),
          penaltyAmount: Number(penaltyAmount),
          rebateAmount: Number(rebateAmount),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update assessment");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxes"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["properties"] });
      onClose();
    },
    onError: (err) => {
      setError(
        err instanceof Error ? err.message : "Failed to update assessment"
      );
    },
  });

  if (!tax) return null;

  const computedTotal = Math.max(
    0,
    Number(baseAmount || 0) +
      Number(penaltyAmount || 0) -
      Number(rebateAmount || 0)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-tax-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div>
            <h3
              id="edit-tax-modal-title"
              className="text-base font-bold text-slate-900"
            >
              Update Assessment {tax.assessmentId}
            </h3>
            <p className="text-xs text-slate-600">
              {tax.citizen.name} • {tax.property.parcelOrShopNo} (
              {tax.property.wardNo})
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (updateMutation.isPending) return;
            setError("");
            updateMutation.mutate();
          }}
          className="space-y-4 p-6"
        >
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="edit-tax-title"
              className="mb-1.5 block text-xs font-semibold text-slate-800"
            >
              Assessment Title
            </label>
            <input
              id="edit-tax-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-tax-status"
                className="mb-1.5 block text-xs font-semibold text-slate-800"
              >
                Billing Status
              </label>
              <select
                id="edit-tax-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "PENDING" | "OVERDUE")
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                <option value="PENDING">PENDING</option>
                <option value="OVERDUE">OVERDUE</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-tax-base"
                className="mb-1.5 block text-xs font-semibold text-slate-800"
              >
                Base Amount (INR)
              </label>
              <input
                id="edit-tax-base"
                type="number"
                min="1"
                required
                value={baseAmount}
                onChange={(e) => setBaseAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="edit-tax-penalty"
                className="mb-1.5 block text-xs font-semibold text-slate-800"
              >
                Late Penalty (INR)
              </label>
              <input
                id="edit-tax-penalty"
                type="number"
                min="0"
                value={penaltyAmount}
                onChange={(e) => setPenaltyAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="edit-tax-rebate"
                className="mb-1.5 block text-xs font-semibold text-slate-800"
              >
                Officer Rebate / Waiver (INR)
              </label>
              <input
                id="edit-tax-rebate"
                type="number"
                min="0"
                value={rebateAmount}
                onChange={(e) => setRebateAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs">
            <span className="font-semibold text-emerald-900">
              Updated Payable Total
            </span>
            <span className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
              ₹{computedTotal.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {updateMutation.isPending && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              {updateMutation.isPending
                ? "Updating..."
                : "Save Changes & Sync"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
