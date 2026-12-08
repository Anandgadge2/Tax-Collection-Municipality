"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  UploadCloud,
  Cloud,
  CheckCircle2,
  ExternalLink,
  Copy,
  FileText,
  AlertCircle,
} from "lucide-react";

interface StoredDocument {
  id: string;
  title: string;
  fileName: string;
  assetKey: string;
  url: string;
  mimeType: string;
  bytes: number;
  category: string;
  createdAt: string;
  uploadedByOfficer: {
    name: string;
    employeeId: string;
  } | null;
}

export default function CloudinaryVaultTab() {
  const queryClient = useQueryClient();
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] = useState("PROPERTY_DEED");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [latestUpload, setLatestUpload] = useState<{
    assetKey: string;
    url: string;
    simulated?: boolean;
  } | null>(null);

  const vaultQuery = useQuery({
    queryKey: ["cloudinary-vault"],
    queryFn: async () => {
      const res = await fetch("/api/upload");
      if (!res.ok) throw new Error("Failed to load Cloudinary documents");
      return (await res.json()) as {
        provider: string;
        cloudName: string;
        folder: string;
        documents: StoredDocument[];
      };
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      form.append("title", docTitle.trim() || file.name);
      form.append("category", docCategory);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cloudinary upload failed");
      return data;
    },
    onSuccess: (data) => {
      setUploadError("");
      setDocTitle("");
      setLatestUpload({
        assetKey: data.assetKey,
        url: data.url,
        simulated: data.simulated,
      });
      queryClient.invalidateQueries({ queryKey: ["cloudinary-vault"] });
    },
    onError: (err) => {
      setUploadError(
        err instanceof Error ? err.message : "Failed to upload to Cloudinary"
      );
    },
  });

  const copyUrl = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const docs = vaultQuery.data?.documents ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Cloudinary Municipal Media Vault
          </h2>
          <p className="text-xs text-slate-600">
            Upload property deeds, shop inspection photos, tax notices, and
            archived receipts directly to Cloudinary.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
          <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            Cloudinary Active ({vaultQuery.data?.cloudName || "angjrtu9"} /{" "}
            {vaultQuery.data?.folder || "civictax-municipal"})
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <UploadCloud
              className="h-5 w-5 text-emerald-700"
              aria-hidden="true"
            />
            <h3 className="text-sm font-bold text-slate-900">
              Upload Municipal Asset
            </h3>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="vault-doc-title"
                className="mb-1 block text-xs font-semibold text-slate-800"
              >
                Document Title (Optional)
              </label>
              <input
                id="vault-doc-title"
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="e.g. Ward-07 Plot 42 Inspection Photo"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="vault-doc-category"
                className="mb-1 block text-xs font-semibold text-slate-800"
              >
                Asset Category
              </label>
              <select
                id="vault-doc-category"
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                <option value="PROPERTY_DEED">Property Deed / Registry</option>
                <option value="SHOP_INSPECTION">Shop Inspection Photo</option>
                <option value="TAX_NOTICE">Official Tax Notice</option>
                <option value="RECEIPT_ARCHIVE">Receipt Archive</option>
              </select>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{uploadError}</span>
              </div>
            )}

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-emerald-600 hover:bg-emerald-50/40">
              <Cloud className="mb-2 h-7 w-7 text-emerald-700" aria-hidden="true" />
              <span className="text-xs font-semibold text-slate-800">
                {uploadMutation.isPending
                  ? "Uploading to Cloudinary..."
                  : "Click to select image or PDF to upload"}
              </span>
              <span className="mt-1 text-[11px] text-slate-500">
                Stored securely in Cloudinary folder{" "}
                <code>{vaultQuery.data?.folder || "civictax-municipal"}</code>
              </span>
              <input
                type="file"
                className="hidden"
                disabled={uploadMutation.isPending}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadMutation.mutate(f);
                  e.target.value = "";
                }}
              />
            </label>

            {latestUpload && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Uploaded to Cloudinary
                  {latestUpload.simulated && (
                    <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      Simulated Fallback
                    </span>
                  )}
                </div>
                <div className="mt-1 break-all font-mono text-[11px] text-slate-700">
                  {latestUpload.assetKey}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Uploaded Assets Table */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Stored Cloudinary Assets ({docs.length})
            </h3>
            <span className="text-xs text-slate-500">
              Audit-logged per officer upload
            </span>
          </div>

          {docs.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-600">
              No documents uploaded yet. Upload a file on the left to store it
              in Cloudinary and list it here.
            </div>
          ) : (
            <div className="space-y-2.5">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 text-xs sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-bold text-slate-900">
                        {doc.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-slate-200">
                          {doc.category}
                        </span>
                        <span className="tabular-nums">
                          {Math.max(1, Math.round(doc.bytes / 1024))} KB
                        </span>
                        {doc.uploadedByOfficer && (
                          <span>by {doc.uploadedByOfficer.name}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyUrl(doc.id, doc.url)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>{copiedId === doc.id ? "Copied" : "Copy URL"}</span>
                    </button>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-800"
                    >
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      <span>Open</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
