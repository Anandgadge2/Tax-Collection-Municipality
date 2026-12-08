import Link from "next/link";
import { ArrowLeft, Landmark } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-slate-900">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Landmark className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
          HTTP 404
        </p>
        <h1 className="mt-1 text-xl font-bold text-slate-900">
          Municipal Page Not Found
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          The requested portal route does not exist. Return to the Officer
          Sign-In portal to access the Municipal Command Center.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Officer Portal
        </Link>
      </div>
    </main>
  );
}
