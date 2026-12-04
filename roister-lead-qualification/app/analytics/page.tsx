
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock3,
  FileWarning,
  RefreshCw,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";

type Campaign = {
  id: string;
  name: string;
  status: string;
  createdAt: string;
  stats?: {
    totalImported?: number;
    preprocessingRejected?: number;
    remainingAfterPreprocessing?: number;
    finalQualified?: number;
    finalRejected?: number;
    finalPending?: number;
  };
};

const numberFormat = new Intl.NumberFormat("en-IN");

function formatNumber(value: number) {
  return numberFormat.format(value);
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
          <Icon size={19} />
        </div>
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">
        {formatNumber(value)}
      </p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

export default function AnalyticsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadAnalytics() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/campaigns", {
        cache: "no-store",
      });
      const payload = await response.json();

      if (!response.ok || payload.success === false) {
        throw new Error(payload.message || "Unable to load analytics.");
      }

      setCampaigns(Array.isArray(payload.data) ? payload.data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAnalytics();
  }, []);

  const totals = useMemo(() => {
    return campaigns.reduce(
      (result, campaign) => {
        const stats = campaign.stats ?? {};

        result.imported += stats.totalImported ?? 0;
        result.qualified += stats.finalQualified ?? 0;
        result.rejected += stats.finalRejected ?? 0;
        result.pending += stats.finalPending ?? 0;
        result.preprocessingRejected +=
          stats.preprocessingRejected ?? 0;

        return result;
      },
      {
        imported: 0,
        qualified: 0,
        rejected: 0,
        pending: 0,
        preprocessingRejected: 0,
      }
    );
  }, [campaigns]);

  const qualificationRate =
    totals.qualified + totals.rejected > 0
      ? (totals.qualified / (totals.qualified + totals.rejected)) * 100
      : 0;

  const maxCampaignLeads = Math.max(
    1,
    ...campaigns.map((campaign) => campaign.stats?.totalImported ?? 0)
  );

  const navigation = [
    { label: "Overview", href: "/" },
    { label: "Campaigns", href: "/" },
    { label: "Leads", href: "/leads" },
    { label: "Analytics", href: "/analytics" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-800 bg-[#111827] text-white lg:flex">
        <div className="border-b border-slate-800 px-6 py-6">
          <h1 className="text-2xl font-bold tracking-tight">
            Roister<span className="text-violet-400">.</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Lead qualification workspace
          </p>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Workspace
          </p>
          <nav className="space-y-1">
            {navigation.map((item) => (
              <button
                key={item.label}
                onClick={() => {
                  window.location.href = item.href;
                }}
                className={`w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                  item.label === "Analytics"
                    ? "bg-violet-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-800 p-5">
          <p className="text-xs text-slate-400">Lead List Qualification</p>
          <p className="mt-1 text-xs text-slate-500">Analytics workspace</p>
        </div>
      </aside>

      <main className="lg:pl-64">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur sm:px-8">
          <div>
            <p className="text-xs font-medium text-slate-400">
              WORKSPACE / ANALYTICS
            </p>
            <h2 className="mt-1 text-lg font-semibold">Analytics overview</h2>
          </div>
          <button
            onClick={() => void loadAnalytics()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </header>

        <div className="mx-auto max-w-7xl space-y-7 p-5 sm:p-8">
          <section>
            <h3 className="text-2xl font-semibold tracking-tight">
              Performance overview
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Monitor lead processing and qualification across your campaigns.
            </p>
          </section>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Loading analytics...
            </div>
          ) : (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label="Total imported"
                  value={totals.imported}
                  description="All imported lead records"
                  icon={Users}
                />
                <MetricCard
                  label="Qualified leads"
                  value={totals.qualified}
                  description="Passed all qualification checks"
                  icon={CheckCircle2}
                />
                <MetricCard
                  label="Rejected leads"
                  value={totals.rejected}
                  description="Rejected after qualification"
                  icon={XCircle}
                />
                <MetricCard
                  label="Pending leads"
                  value={totals.pending}
                  description="Awaiting qualification"
                  icon={Clock3}
                />
              </section>

              <section className="grid gap-5 xl:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">Qualification outcome</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Qualified share of processed leads
                      </p>
                    </div>
                    <TrendingUp className="text-violet-600" size={20} />
                  </div>

                  <div className="mt-8 flex items-end justify-between">
                    <p className="text-4xl font-semibold tracking-tight">
                      {qualificationRate.toFixed(1)}%
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatNumber(totals.qualified)} qualified /{" "}
                      {formatNumber(totals.qualified + totals.rejected)} processed
                    </p>
                  </div>

                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-violet-600 transition-all"
                      style={{ width: `${qualificationRate}%` }}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-5 text-xs text-slate-500">
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
                      Qualified
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      Rejected
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-2">
                    <FileWarning size={19} className="text-amber-600" />
                    <h3 className="font-semibold">Preprocessing</h3>
                  </div>
                  <p className="mt-6 text-3xl font-semibold">
                    {formatNumber(totals.preprocessingRejected)}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Records rejected before AI qualification
                  </p>
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-xs leading-5 text-slate-500">
                      Includes blank emails, malformed emails, and duplicate
                      email records.
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">Campaign performance</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Lead volume and qualification progress by campaign
                    </p>
                  </div>
                  <BarChart3 size={20} className="text-violet-600" />
                </div>

                {campaigns.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-500">
                    No campaigns available yet.
                  </p>
                ) : (
                  <div className="mt-6 space-y-6">
                    {campaigns.map((campaign) => {
                      const stats = campaign.stats ?? {};
                      const imported = stats.totalImported ?? 0;
                      const qualified = stats.finalQualified ?? 0;
                      const rejected = stats.finalRejected ?? 0;
                      const pending = stats.finalPending ?? 0;

                      return (
                        <div key={campaign.id}>
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold">
                                {campaign.name}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {formatNumber(imported)} imported
                              </p>
                            </div>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-600">
                              {campaign.status}
                            </span>
                          </div>

                          <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="bg-violet-600"
                              style={{
                                width: `${(qualified / maxCampaignLeads) * 100}%`,
                              }}
                            />
                            <div
                              className="bg-red-400"
                              style={{
                                width: `${(rejected / maxCampaignLeads) * 100}%`,
                              }}
                            />
                            <div
                              className="bg-slate-300"
                              style={{
                                width: `${(pending / maxCampaignLeads) * 100}%`,
                              }}
                            />
                          </div>

                          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                            <span>Qualified: {formatNumber(qualified)}</span>
                            <span>Rejected: {formatNumber(rejected)}</span>
                            <span>Pending: {formatNumber(pending)}</span>
                            <span>
                              Preprocessing rejected:{" "}
                              {formatNumber(stats.preprocessingRejected ?? 0)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="flex items-start gap-3 rounded-2xl border border-violet-100 bg-violet-50/70 p-5">
                <Activity className="mt-0.5 text-violet-600" size={19} />
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Analytics summary
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Tracking {formatNumber(campaigns.length)} campaigns and{" "}
                    {formatNumber(totals.imported)} imported records across
                    your workspace.
                  </p>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
