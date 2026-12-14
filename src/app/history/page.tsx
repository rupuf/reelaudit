"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Clock, Loader2, Search, Trash2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";

interface AuditSummaryRow {
  id: string;
  file_name: string;
  platform: string;
  niche: string;
  language: string;
  engine: string;
  viral_score: number;
  hook_score: number;
  retention_score: number;
  av_score: number;
  verdict: string;
  created_at: string;
}

export default function HistoryPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [items, setItems] = useState<AuditSummaryRow[]>([]);
  const [fetching, setFetching] = useState(true);
  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("All");

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login?next=/history");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/audits")
      .then((r) => (r.ok ? r.json() : { audits: [] }))
      .then((d) => setItems(d.audits || []))
      .finally(() => setFetching(false));
  }, [user]);

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/audits/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== id));
    }
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090B]">
        <Loader2 className="h-7 w-7 animate-spin text-violet-400" />
      </div>
    );
  }

  const filtered = items.filter((it) => {
    const matchQ =
      it.file_name.toLowerCase().includes(query.toLowerCase()) ||
      it.niche.toLowerCase().includes(query.toLowerCase());
    const matchP = platformFilter === "All" || it.platform === platformFilter;
    return matchQ && matchP;
  });

  return (
    <div className="min-h-screen bg-[#09090B]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-white">Your Video Audit History</h1>
            <p className="mt-1 text-xs text-zinc-400">
              All completed Reel &amp; YouTube video audits saved to your account.
            </p>
          </div>
          <Link
            href="/studio"
            className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-500"
          >
            + Audit New Video
          </Link>
        </div>

        {/* Search & Platform Filter */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search filename or niche..."
              className="w-full rounded-xl border border-zinc-800 bg-[#111116] py-2 pl-9 pr-3 text-xs text-white placeholder-zinc-500 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5">
            {["All", "Instagram Reels", "YouTube Shorts", "YouTube Long"].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatformFilter(p)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                  platformFilter === p
                    ? "border-violet-500 bg-violet-500/20 text-white"
                    : "border-zinc-800 bg-[#111116] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {fetching ? (
          <div className="py-16 text-center text-xs text-zinc-500">Loading history...</div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-zinc-800 bg-[#111116] p-10 text-center">
            <Clock className="mx-auto h-8 w-8 text-zinc-500" />
            <h2 className="mt-3 text-base font-bold text-white">No Audits Found</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Run your first Reel or YouTube audit in Studio and it will be saved permanently here.
            </p>
            <Link
              href="/studio"
              className="mt-4 inline-block rounded-xl bg-zinc-800 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
            >
              Open Studio
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-[#111116] p-4 transition hover:border-zinc-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                      {item.platform}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="mt-2.5 truncate text-sm font-bold text-white">{item.file_name}</h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    {item.niche} • {item.verdict}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-zinc-800/80 bg-[#09090B] p-2.5 text-center">
                    <div>
                      <div className="text-[10px] text-zinc-500">Viral</div>
                      <div className="text-sm font-extrabold text-violet-400">{item.viral_score}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-zinc-500">Hook</div>
                      <div className="text-sm font-extrabold text-orange-400">{item.hook_score}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-zinc-500">Retention</div>
                      <div className="text-sm font-extrabold text-emerald-400">{item.retention_score}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <Link
                    href={`/studio?auditId=${encodeURIComponent(item.id)}`}
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
                  >
                    <span>Open Dashboard</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="rounded-xl border border-zinc-800 p-2 text-zinc-400 hover:border-rose-500/40 hover:text-rose-400"
                    title="Delete Audit"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
