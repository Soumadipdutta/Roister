
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowDownToLine,
  ArrowUpRight,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock3,
  FileText,
  LayoutDashboard,
  Loader2,
  Plus,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";

type Campaign = {
  id: string;
  name: string;
  description?: string | null;
  status?: string;
  createdAt?: string;
stats?: {
  totalImported?: number;
  finalQualified?: number;
  finalRejected?: number;
  finalPending?: number;
  preprocessingRejected?: number;
} | null;
};

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Campaigns", icon: BriefcaseBusiness, active: true },
  { label: "Leads", icon: Users },
  { label: "Analytics", icon: BarChart3 },
];

function formatDate(date?: string) {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getCampaigns(payload: any): Campaign[] {
  const data = payload?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.campaigns)) return data.campaigns;
  if (Array.isArray(payload?.campaigns)) return payload.campaigns;
  return [];
}

export default function Dashboard() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [campaignName, setCampaignName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/campaigns", { cache: "no-store" });
      const payload = await response.json();

      if (!response.ok || payload.success === false) {
        throw new Error(payload.message || "Unable to load campaigns.");
      }

      setCampaigns(getCampaigns(payload));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  async function createCampaign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setCreateError("");

    try {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: campaignName.trim(),
          description: description.trim(),
        }),
      });

      const payload = await response.json();

      if (!response.ok || payload.success === false) {
        throw new Error(payload.message || "Campaign creation failed.");
      }

      setCampaignName("");
      setDescription("");
      setModalOpen(false);
      await loadCampaigns();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setCreating(false);
    }
  }

  const filteredCampaigns = campaigns.filter((campaign) =>
    campaign.name.toLowerCase().includes(search.toLowerCase()),
  );

  const totalLeads = campaigns.reduce(
    (sum, campaign) => sum + (campaign.stats?.totalImported ?? 0),
    0,
  );

  const qualifiedLeads = campaigns.reduce(
    (sum, campaign) => sum + (campaign.stats?.finalQualified ?? 0),
    0,
  );

  const rejectedLeads = campaigns.reduce(
  (sum, campaign) => sum + (campaign.stats?.finalRejected ?? 0),
  0,
);

const pendingLeads = campaigns.reduce(
  (sum, campaign) => sum + (campaign.stats?.finalPending ?? 0),
  0,
);

  const activeCampaigns = campaigns.filter((campaign) =>
    ["processing", "running", "active"].includes(
      (campaign.status ?? "").toLowerCase(),
    ),
  ).length;

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[250px] flex-col bg-[#111827] text-slate-300 lg:flex">
        <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-7">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500 text-lg font-bold text-white">
            r
          </div>
          <span className="text-xl font-bold tracking-tight text-white">
            roister<span className="text-violet-400">.</span>
          </span>
        </div>

        <div className="px-5 pt-8">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Workspace
          </p>
          <nav className="space-y-1">
            {navigation.map(({ label, icon: Icon, active }) => (
  <button
    key={label}
    type="button"
    onClick={() => {
      const routes: Record<string, string> = {
        Overview: "/",
        Campaigns: "/",
        Leads: "/leads",
        Analytics: "/analytics",
      };

      window.location.href = routes[label];
    }}
    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
      active
        ? "bg-violet-500/15 text-violet-300"
        : "text-slate-400 hover:bg-white/5 hover:text-white"
    }`}
  >
    <Icon size={18} />
    {label}
  </button>
))}
          </nav>

          <p className="mb-3 mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Preferences
          </p>
          <nav className="space-y-1">
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400">
              <Settings size={18} /> Settings
            </button>
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400">
              <CircleHelp size={18} /> Help & support
            </button>
          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-5">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-400/20 text-sm font-semibold text-violet-200">
              U
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                Workspace
              </p>
              <p className="text-xs text-slate-400">Free plan</p>
            </div>
            <ChevronDown className="ml-auto text-slate-500" size={16} />
          </div>
        </div>
      </aside>

      <main className="lg:pl-[250px]">
        <header className="sticky top-0 z-10 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-md sm:px-8 lg:px-10">
          <div>
            <p className="text-xs text-slate-400">Workspace / Campaigns</p>
            <h1 className="mt-0.5 text-lg font-bold tracking-tight text-slate-900">
              Campaign dashboard
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              aria-label="Notifications"
              className="relative rounded-lg border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"
            >
              <Bell size={18} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-500" />
            </button>
            <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700 sm:flex">
              U
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-violet-600">
                Your workspace
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Good to see you again.
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Manage campaigns, qualify leads, and turn prospects into
                opportunities.
              </p>
            </div>
            <button
              onClick={() => {
                setCreateError("");
                setModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-violet-200 transition hover:bg-violet-700"
            >
              <Plus size={18} /> Create campaign
            </button>
          </div>

<section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
  {[
    {
      label: "Total campaigns",
      value: campaigns.length,
      icon: BriefcaseBusiness,
      note: "Created in your workspace",
    },
    {
      label: "Leads imported",
      value: totalLeads.toLocaleString(),
      icon: Users,
      note: "Across all campaigns",
    },
    {
      label: "Qualified leads",
      value: qualifiedLeads.toLocaleString(),
      icon: CheckCircle2,
      note: "Passed all qualification checks",
    },
    {
      label: "Rejected leads",
      value: rejectedLeads.toLocaleString(),
      icon: X,
      note: "Did not pass qualification",
    },
  ].map(({ label, value, icon: Icon, note }) => (
    <div
      key={label}
      className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-100/60"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className="rounded-lg bg-violet-50 p-2.5 text-violet-600">
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-2 text-xs text-slate-400">{note}</p>
    </div>
  ))}
</section>

          <section className="mt-9">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Your campaigns
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  View and manage your lead qualification campaigns.
                </p>
              </div>
              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search campaigns..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                />
              </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm shadow-slate-100/60">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <p className="text-sm font-semibold text-slate-800">
                  All campaigns{" "}
                  <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                    {campaigns.length}
                  </span>
                </p>
                <button
                  onClick={loadCampaigns}
                  className="text-xs font-semibold text-violet-600 hover:text-violet-800"
                >
                  Refresh
                </button>
              </div>

              {loading ? (
                <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500">
                  <Loader2 className="animate-spin" size={18} />
                  Loading campaigns...
                </div>
              ) : error ? (
                <div className="p-10 text-center">
                  <p className="text-sm font-semibold text-red-600">{error}</p>
                  <button
                    onClick={loadCampaigns}
                    className="mt-3 text-sm font-semibold text-violet-600"
                  >
                    Try again
                  </button>
                </div>
              ) : filteredCampaigns.length === 0 ? (
                <div className="flex min-h-64 flex-col items-center justify-center px-5 py-12 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                    <FileText size={25} />
                  </div>
                  <h4 className="mt-4 text-base font-semibold text-slate-800">
                    {search ? "No matching campaigns" : "No campaigns yet"}
                  </h4>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                    {search
                      ? "Try another search term."
                      : "Create your first campaign to upload leads and start qualifying your prospects."}
                  </p>
                  {!search && (
                    <button
                      onClick={() => setModalOpen(true)}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
                    >
                      <Plus size={16} /> Create your first campaign
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1050px] text-left">
                    <thead className="bg-slate-50/80">
                      <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <th className="px-5 py-3.5">Campaign name</th>
                        <th className="px-5 py-3.5">Imported</th>
<th className="px-5 py-3.5">Qualified</th>
<th className="px-5 py-3.5">Rejected</th>
<th className="px-5 py-3.5">Pending</th>
<th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5">Created</th>
                        <th className="px-5 py-3.5">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCampaigns.map((campaign) => (
                        <tr
                          key={campaign.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                                <BriefcaseBusiness size={17} />
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-slate-800">
                                  {campaign.name}
                                </p>
                                <p className="mt-0.5 max-w-[220px] truncate text-xs text-slate-400">
                                  {campaign.description || "No description"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-sm font-medium text-slate-600">
  {campaign.stats?.totalImported?.toLocaleString() ?? "—"}
</td>

<td className="px-5 py-4 text-sm font-medium text-emerald-600">
  {campaign.stats?.finalQualified?.toLocaleString() ?? "0"}
</td>

<td className="px-5 py-4 text-sm font-medium text-red-600">
  {campaign.stats?.finalRejected?.toLocaleString() ?? "0"}
</td>

<td className="px-5 py-4 text-sm font-medium text-amber-600">
  {campaign.stats?.finalPending?.toLocaleString() ?? "0"}
</td>
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-600">
                              <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                              {campaign.status || "Draft"}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-500">
                            {formatDate(campaign.createdAt)}
                          </td>
                          <td className="px-5 py-4">
                            <button
                              onClick={() =>
                                (window.location.href = `/campaigns/${campaign.id}`)
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-800"
                            >
                              Open <ArrowUpRight size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                <p className="text-xs text-slate-400">
                  Showing {filteredCampaigns.length} of {campaigns.length}{" "}
                  campaigns
                </p>
                <span className="text-xs text-slate-400">
                  Updated just now
                </span>
              </div>
            </div>
          </section>

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-400">
            <p>© 2026 Roister. Lead qualification workspace.</p>
            <p>Built for smarter prospecting.</p>
          </footer>
        </div>
      </main>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Create campaign
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Start a new lead qualification workflow.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={createCampaign} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="campaign-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Campaign name
                </label>
                <input
                  id="campaign-name"
                  required
                  minLength={3}
                  maxLength={255}
                  value={campaignName}
                  onChange={(event) => setCampaignName(event.target.value)}
                  placeholder="e.g. North America SaaS Leads"
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                />
              </div>
              <div>
                <label
                  htmlFor="campaign-description"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Description <span className="text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="campaign-description"
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="What is this campaign about?"
                  className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                />
              </div>

              {createError && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {createError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creating && <Loader2 size={15} className="animate-spin" />}
                  Create campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
