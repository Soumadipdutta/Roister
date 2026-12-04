
"use client";

import { useEffect, useState } from "react";
import { Users, Loader2, ChevronDown } from "lucide-react";
import LeadsTable from "../campaigns/[campaignId]/leads-table";

type Campaign = {
  id: string;
  name: string;
  status: string;
};

export default function LeadsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCampaigns() {
      try {
        const response = await fetch("/api/campaigns", {
          cache: "no-store",
        });

        const payload = await response.json();

        if (!response.ok || !payload.success) {
          throw new Error(payload.error || "Failed to load campaigns");
        }

        const data = payload.data;
        const items = Array.isArray(data)
          ? data
          : data?.campaigns ?? [];

        setCampaigns(items);

        if (items.length > 0) {
          setSelectedCampaign(items[0].id);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load campaigns"
        );
      } finally {
        setLoading(false);
      }
    }

    loadCampaigns();
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-8 lg:px-10">
      <div className="mx-auto max-w-[1600px] space-y-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-violet-600">
              <Users size={16} />
              Lead Management
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Leads
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Explore, search, and review leads across your campaigns.
            </p>
          </div>

          <div className="relative min-w-64">
            <label
              htmlFor="campaign-select"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Select campaign
            </label>

            <select
              id="campaign-select"
              value={selectedCampaign}
              onChange={(event) => setSelectedCampaign(event.target.value)}
              disabled={loading || campaigns.length === 0}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-3 pr-10 text-sm font-medium text-slate-700 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100 disabled:opacity-60"
            >
              {campaigns.map((campaign) => (
                <option key={campaign.id} value={campaign.id}>
                  {campaign.name}
                </option>
              ))}
            </select>

            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-4 top-[42px] text-slate-400"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500">
            <Loader2 size={20} className="animate-spin" />
            Loading campaigns...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <Users size={32} className="mx-auto mb-4 text-slate-400" />
            <h2 className="font-semibold text-slate-900">
              No campaigns yet
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Create a campaign and upload a lead list to explore your leads.
            </p>
          </div>
        ) : selectedCampaign ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <LeadsTable
              campaignId={selectedCampaign}
              refreshKey={0}
            />
          </div>
        ) : null}
      </div>
    </main>
  );
}
