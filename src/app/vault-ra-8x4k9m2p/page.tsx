"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  CreditCard,
  Crown,
  Eye,
  EyeOff,
  IndianRupee,
  KeyRound,
  Loader2,
  PlugZap,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";
import { AccessState, AdminSettings, PaymentRecord, UserPublic } from "@/types/audit";
import { AI_PROVIDERS, getProviderMeta } from "@/lib/aiProviders";

type AdminTab = "overview" | "users" | "settings" | "payments";

interface AdminUserRow extends UserPublic {
  access: AccessState;
}

interface OverviewResponse {
  kpis: {
    totalUsers: number;
    activeTrials: number;
    activeStarters?: number;
    activePros: number;
    expiredUsers: number;
    totalRevenueInr: number;
    paidOrdersCount: number;
    totalAudits: number;
  };
  chartData: Array<{ day: string; signups: number; revenueInr: number }>;
  recentAudits: Array<{
    id: string;
    file_name: string;
    platform: string;
    niche: string;
    engine: string;
    viral_score: number;
    verdict: string;
    created_at: string;
    user_email: string;
  }>;
  payments: PaymentRecord[];
}

export default function AdminPanelPage() {
  const { user, loading, refreshAuth } = useAuth();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [userSearch, setUserSearch] = useState("");

  const [showRzpSecret, setShowRzpSecret] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [testingRzp, setTestingRzp] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const loadAllAdminData = async () => {
    const [ovRes, uRes, sRes] = await Promise.all([
      fetch("/api/admin/overview", { cache: "no-store" }),
      fetch("/api/admin/users", { cache: "no-store" }),
      fetch("/api/admin/settings", { cache: "no-store" }),
    ]);
    if (ovRes.ok) setOverview(await ovRes.json());
    if (uRes.ok) {
      const ud = await uRes.json();
      setUsers(ud.users || []);
    }
    if (sRes.ok) {
      const sd = await sRes.json();
      setSettings(sd.settings || null);
    }
  };

  useEffect(() => {
    if (user?.role === "admin") {
      loadAllAdminData();
    }
  }, [user]);

  const notify = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 5000);
  };

  const handleUserAction = async (userId: string, action: string) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(false, data.error || "Action failed.");
      return;
    }
    notify(true, `Updated user (${action.replace(/_/g, " ")}).`);
    await loadAllAdminData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save.");
      setSettings(data.settings);
      await refreshAuth();
      notify(true, "All Razorpay, AI & Subscription settings saved cleanly!");
    } catch (err) {
      notify(false, err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestRazorpay = async () => {
    if (!settings) return;
    setTestingRzp(true);
    try {
      const res = await fetch("/api/admin/test-razorpay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpay_key_id: settings.razorpay_key_id,
          razorpay_key_secret: settings.razorpay_key_secret,
        }),
      });
      const data = await res.json();
      notify(Boolean(data.ok), data.message || "Test completed.");
    } catch (err) {
      notify(false, err instanceof Error ? err.message : "Connection test failed.");
    } finally {
      setTestingRzp(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090B]">
        <Loader2 className="h-7 w-7 animate-spin text-violet-400" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#09090B]">
        <Navbar />
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-white">Admin Access Required</h1>
          <p className="mt-2 text-xs text-zinc-400">
            This control center is restricted to ReelAudit administrators. Sign in with your Admin credentials to manage Razorpay API keys, users, and revenue.
          </p>
          <Link
            href="/login?next=/admin"
            className="mt-5 inline-block rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-violet-500"
          >
            Go to Admin Login
          </Link>
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#09090B]">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-orange-500 text-white shadow-lg">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white sm:text-2xl">
                Enterprise Admin Panel
              </h1>
              <p className="text-xs text-zinc-400">
                Manage Razorpay API keys, ₹299/mo subscriptions, 3-day trials, Gemini AI &amp; revenue
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadAllAdminData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#111116] px-3.5 py-2 text-xs font-semibold text-zinc-300 hover:bg-zinc-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh Data</span>
          </button>
        </div>

        {toast && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
              toast.ok
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-rose-500/40 bg-rose-500/15 text-rose-300"
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast.text}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-1.5 rounded-2xl border border-zinc-800 bg-[#111116] p-1.5">
          {(
            [
              { id: "overview", label: "Overview & Revenue", icon: Activity },
              { id: "users", label: `Users & Trials (${users.length})`, icon: Users },
              { id: "settings", label: "Razorpay, Trial & AI Settings", icon: KeyRound },
              { id: "payments", label: `Payments Ledger (${overview?.payments.length ?? 0})`, icon: CreditCard },
            ] as Array<{ id: AdminTab; label: string; icon: typeof Activity }>
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                tab === id
                  ? "bg-violet-600 text-white shadow"
                  : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-200"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && overview && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: "Total Revenue", val: `₹${overview.kpis.totalRevenueInr}`, icon: IndianRupee, col: "text-emerald-400" },
                { label: "Pro (₹499) Users", val: overview.kpis.activePros, icon: Crown, col: "text-violet-400" },
                { label: "Starter (₹299) Users", val: overview.kpis.activeStarters ?? 0, icon: Users, col: "text-amber-400" },
                { label: "Total Signups", val: overview.kpis.totalUsers, icon: ShieldCheck, col: "text-white" },
                { label: "Total Video Audits", val: overview.kpis.totalAudits, icon: Activity, col: "text-orange-400" },
              ].map(({ label, val, icon: Icon, col }) => (
                <div key={label} className="rounded-2xl border border-zinc-800 bg-[#111116] p-4">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>{label}</span>
                    <Icon className="h-4 w-4 text-zinc-500" />
                  </div>
                  <div className={`mt-2 text-2xl font-extrabold ${col}`}>{val}</div>
                </div>
              ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-zinc-800 bg-[#111116] p-5 lg:col-span-7">
                <h3 className="text-sm font-bold text-white">7-Day Revenue (₹) &amp; New Signups</h3>
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                      <XAxis dataKey="day" stroke="#71717A" fontSize={11} />
                      <YAxis stroke="#71717A" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#09090B",
                          borderColor: "#3F3F46",
                          borderRadius: "12px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="revenueInr" name="Revenue (₹)" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="signups" name="Signups" fill="#f97316" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-[#111116] p-5 lg:col-span-5">
                <h3 className="text-sm font-bold text-white">Recent Video Audits</h3>
                <div className="mt-3 space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {overview.recentAudits.length === 0 ? (
                    <p className="py-8 text-center text-xs text-zinc-500">No audits yet.</p>
                  ) : (
                    overview.recentAudits.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between rounded-xl border border-zinc-800/80 bg-[#09090B] px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="truncate font-semibold text-white">{a.file_name}</div>
                          <div className="truncate text-[11px] text-zinc-500">
                            {a.user_email} • {a.platform} • {a.engine}
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-violet-500/15 px-2 py-1 font-bold text-violet-300">
                          {a.viral_score}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* USERS & TRIALS TAB */}
        {tab === "users" && (
          <div className="mt-6 rounded-2xl border border-zinc-800 bg-[#111116] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-white">
                  Signed-Up Users &amp; Subscriptions ({users.length} Total)
                </h2>
                <p className="text-[11px] text-zinc-400">
                  Har user ka unique User ID, email, signup date aur active plan (₹299 Starter / ₹499 Pro)
                </p>
              </div>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search ID, name or email..."
                  className="w-full rounded-xl border border-zinc-800 bg-[#09090B] py-1.5 pl-8 pr-3 text-xs text-white focus:border-violet-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500">
                    <th className="py-2 pr-3">User ID</th>
                    <th className="py-2 pr-3">User &amp; Signup</th>
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2 pr-3">Plan Status</th>
                    <th className="py-2 pr-3">Audits</th>
                    <th className="py-2">Admin Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-3 font-mono text-[11px] text-zinc-400">
                        {u.id}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-white">{u.name}</div>
                        <div className="text-[11px] text-zinc-400">{u.email}</div>
                        <div className="text-[10px] text-zinc-500">
                          Joined {new Date(u.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-3 pr-3 uppercase text-[10px] font-bold text-zinc-300">
                        {u.role}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            u.access.status === "admin" || u.access.status === "pro"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : u.access.status === "starter"
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {u.access.status === "expired" ? "UNPAID" : u.access.status}{" "}
                          {u.access.status === "starter" || u.access.status === "pro"
                            ? `(${u.access.daysLeft}d)`
                            : ""}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-mono text-zinc-300">{u.auditsCount}</td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleUserAction(u.id, "grant_starter_30d")}
                            className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20"
                          >
                            +30d Starter
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUserAction(u.id, "grant_pro_30d")}
                            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
                          >
                            +30d Pro
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUserAction(u.id, "expire_sub")}
                            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                          >
                            Expire
                          </button>
                          {u.id !== user.id && (
                            <button
                              type="button"
                              onClick={() => handleUserAction(u.id, "toggle_admin")}
                              className="rounded-lg border border-zinc-700 bg-zinc-800 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-zinc-700"
                            >
                              {u.role === "admin" ? "Remove Admin" : "Make Admin"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* RAZORPAY, TRIAL & AI SETTINGS TAB */}
        {tab === "settings" && settings && (
          <form onSubmit={handleSaveSettings} className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Razorpay Config Card */}
            <div className="rounded-2xl border border-zinc-800 bg-[#111116] p-6 lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-white">Razorpay Payment Gateway</h2>
                  <p className="text-xs text-zinc-400">
                    Add your Razorpay API credentials for live/test UPI &amp; Card checkout
                  </p>
                </div>
                <span className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[10px] font-bold uppercase text-violet-300">
                  {settings.razorpay_mode} mode
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Razorpay Key ID (`rzp_test_...` or `rzp_live_...`)
                </label>
                <input
                  type="text"
                  value={settings.razorpay_key_id}
                  onChange={(e) => setSettings({ ...settings, razorpay_key_id: e.target.value })}
                  autoComplete="off"
                  name="rzp_key_id_no_autofill"
                  placeholder="rzp_test_xxxxxxxxxxxxx"
                  className="w-full rounded-xl border border-zinc-800 bg-[#09090B] px-3.5 py-2.5 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Razorpay Key Secret
                </label>
                <div className="relative">
                  <input
                    type={showRzpSecret ? "text" : "password"}
                    autoComplete="new-password"
                    name="rzp_key_secret_no_autofill"
                    value={settings.razorpay_key_secret}
                    onChange={(e) =>
                      setSettings({ ...settings, razorpay_key_secret: e.target.value })
                    }
                    placeholder="Enter Razorpay secret key"
                    className="w-full rounded-xl border border-zinc-800 bg-[#09090B] py-2.5 pl-3.5 pr-10 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRzpSecret(!showRzpSecret)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                  >
                    {showRzpSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Gateway Environment
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["test", "live"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSettings({ ...settings, razorpay_mode: m })}
                      className={`rounded-xl border py-2 text-xs font-bold uppercase ${
                        settings.razorpay_mode === m
                          ? "border-violet-500 bg-violet-500/20 text-white"
                          : "border-zinc-800 bg-[#09090B] text-zinc-400"
                      }`}
                    >
                      {m} Mode
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={testingRzp}
                onClick={handleTestRazorpay}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 py-2.5 text-xs font-bold text-zinc-200 hover:bg-zinc-700 disabled:opacity-50"
              >
                {testingRzp ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlugZap className="h-4 w-4 text-emerald-400" />}
                <span>Test Razorpay Connection</span>
              </button>
            </div>

            {/* Subscription, Trial & Gemini AI Config */}
            <div className="rounded-2xl border border-zinc-800 bg-[#111116] p-6 lg:col-span-6 space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-white">
                  Trial, Pricing &amp; Global Gemini AI
                </h2>
                <p className="text-xs text-zinc-400">
                  Control your 3-day trial, ₹299 monthly pricing, site banner &amp; global Gemini AI key
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-zinc-300">
                    Starter Plan Price (₹/mo)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={settings.monthly_price_inr}
                    onChange={(e) => setSettings({ ...settings, monthly_price_inr: e.target.value })}
                    className="w-full rounded-xl border border-zinc-800 bg-[#09090B] px-3 py-2 text-sm font-bold text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-zinc-300">
                    Pro Plan Price (₹/mo)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={settings.pro_price_inr}
                    onChange={(e) => setSettings({ ...settings, pro_price_inr: e.target.value })}
                    className="w-full rounded-xl border border-zinc-800 bg-[#09090B] px-3 py-2 text-sm font-bold text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Active AI Engine Provider (1-Click Switch)
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {AI_PROVIDERS.map((prov) => {
                    const hasKey = Boolean((settings[prov.keyField] || "").trim());
                    const active = settings.ai_provider === prov.id;
                    return (
                      <button
                        key={prov.id}
                        type="button"
                        onClick={() => {
                          const hasModel = prov.models.some((m) => m.id === settings.ai_model);
                          setSettings({
                            ...settings,
                            ai_provider: prov.id,
                            ai_model: hasModel ? settings.ai_model : prov.defaultModel,
                          });
                        }}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          active
                            ? "border-violet-500 bg-violet-500/20 text-white"
                            : "border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        <span className="truncate">{prov.shortLabel}</span>
                        <span
                          className={`ml-1.5 h-2 w-2 shrink-0 rounded-full ${
                            hasKey ? "bg-emerald-400" : "bg-zinc-700"
                          }`}
                          title={hasKey ? "API key saved" : "No API key"}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {(() => {
                const activeMeta = getProviderMeta(settings.ai_provider);
                const selectedModel = activeMeta.models.some((m) => m.id === settings.ai_model)
                  ? settings.ai_model
                  : activeMeta.defaultModel;
                const currentKeyVal = settings[activeMeta.keyField] || "";

                return (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                        Active Model ({activeMeta.label})
                      </label>
                      <select
                        value={selectedModel}
                        onChange={(e) => setSettings({ ...settings, ai_model: e.target.value })}
                        className="w-full rounded-xl border border-zinc-800 bg-[#09090B] px-3.5 py-2.5 text-xs font-semibold text-white focus:border-violet-500 focus:outline-none"
                      >
                        {activeMeta.models.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                        {activeMeta.keyHint}
                      </label>
                      <div className="relative">
                        <input
                          type={showGeminiKey ? "text" : "password"}
                          autoComplete="new-password"
                          name={`ai_key_${activeMeta.id}_no_autofill`}
                          value={currentKeyVal}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              [activeMeta.keyField]: e.target.value,
                            })
                          }
                          placeholder={activeMeta.keyPlaceholder}
                          className="w-full rounded-xl border border-zinc-800 bg-[#09090B] py-2.5 pl-3.5 pr-10 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowGeminiKey(!showGeminiKey)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                        >
                          {showGeminiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                  Top Announcement Banner Text
                </label>
                <input
                  type="text"
                  value={settings.announcement_banner}
                  onChange={(e) => setSettings({ ...settings, announcement_banner: e.target.value })}
                  className="w-full rounded-xl border border-zinc-800 bg-[#09090B] px-3.5 py-2.5 text-xs text-white focus:border-violet-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-orange-500 py-3 text-xs font-bold text-white shadow-lg hover:brightness-110 disabled:opacity-50"
              >
                {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                <span>Save All Platform Settings</span>
              </button>
            </div>
          </form>
        )}

        {/* PAYMENTS LEDGER TAB */}
        {tab === "payments" && overview && (
          <div className="mt-6 rounded-2xl border border-zinc-800 bg-[#111116] p-5">
            <h2 className="text-sm font-bold text-white">All Razorpay &amp; Sandbox Transactions</h2>
            {overview.payments.length === 0 ? (
              <p className="py-12 text-center text-xs text-zinc-500">No payments yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-500">
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Customer</th>
                      <th className="py-2 pr-3">Order ID</th>
                      <th className="py-2 pr-3">Payment ID</th>
                      <th className="py-2 pr-3">Amount</th>
                      <th className="py-2 pr-3">Mode</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {overview.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3 text-zinc-400">
                          {new Date(p.createdAt).toLocaleString()}
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-white">{p.userEmail}</td>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-zinc-400">
                          {p.razorpayOrderId}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-zinc-400">
                          {p.razorpayPaymentId || "—"}
                        </td>
                        <td className="py-2.5 pr-3 font-bold text-zinc-200">₹{p.amountInr}</td>
                        <td className="py-2.5 pr-3 uppercase text-zinc-400">{p.mode}</td>
                        <td className="py-2.5">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                              p.status === "paid"
                                ? "bg-emerald-500/15 text-emerald-300"
                                : p.status === "failed"
                                  ? "bg-rose-500/15 text-rose-300"
                                  : "bg-amber-500/15 text-amber-300"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
