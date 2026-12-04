
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Users,
  CheckCircle2,
  XCircle,
  Clock3,
  AlertTriangle,
} from "lucide-react";

type Lead = {
  id: string;
  rowNumber: number;
  fullName: string | null;
  title: string | null;
  email: string | null;
  companyName: string | null;
  companyDomain: string | null;
  industry: string | null;
  employeeCount: string | null;
  location: string | null;
  preprocessingStatus: string;
  preprocessingReason: string | null;
  companyFitStatus: string;
  companyFitScore: number | null;
  companyFitReason: string | null;
  titleFitStatus: string;
  titleFitScore: number | null;
  titleFitReason: string | null;
  isPersonalEmail: boolean | null;
  isDomainMatched: boolean | null;
  finalStatus: string;
  finalReason: string | null;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

const statusStyles: Record<string, string> = {
  qualified: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
  pending: "bg-amber-50 text-amber-700",
  fit: "bg-emerald-50 text-emerald-700",
  no_fit: "bg-red-50 text-red-700",
  passed: "bg-emerald-50 text-emerald-700",
};

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
        statusStyles[normalized] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

export default function LeadsTable({
  campaignId,
  refreshKey,
}: {
  campaignId: string;
  refreshKey: number;
}) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        search,
        status,
      });

      const response = await fetch(
        `/api/campaigns/${campaignId}/leads?${params.toString()}`,
        { cache: "no-store" }
      );

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Failed to fetch leads");
      }

      setLeads(payload.data);
      setPagination(payload.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch leads"
      );
    } finally {
      setLoading(false);
    }
  }, [campaignId, page, search, status]);

  useEffect(() => {
    void fetchLeads();
  }, [fetchLeads, refreshKey]);

  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const changeStatus = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-violet-100 p-2 text-violet-700">
              <Users size={19} />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              Lead Results
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Inspect individual lead qualification decisions and evidence.
          </p>
        </div>

        <div className="text-sm text-slate-500">
          {pagination ? (
            <>
              <span className="font-semibold text-slate-900">
                {pagination.total.toLocaleString()}
              </span>{" "}
              leads found
            </>
          ) : (
            "Loading results..."
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 p-5 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => changeSearch(event.target.value)}
            placeholder="Search name, email, company or title..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          />
        </div>

        <select
          value={status}
          onChange={(event) => changeStatus(event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-violet-400"
        >
          <option value="all">All leads</option>
          <option value="qualified">Qualified</option>
          <option value="rejected">Rejected</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      {error && (
        <div className="mx-5 mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
          <button
            onClick={fetchLeads}
            className="ml-2 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Lead</th>
              <th className="px-5 py-3 font-semibold">Company</th>
              <th className="px-5 py-3 font-semibold">Company fit</th>
              <th className="px-5 py-3 font-semibold">Title fit</th>
              <th className="px-5 py-3 font-semibold">Data checks</th>
              <th className="px-5 py-3 font-semibold">Final status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center">
                  <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
                    <Loader2 size={18} className="animate-spin" />
                    Loading leads...
                  </div>
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center">
                  <Users
                    size={28}
                    className="mx-auto mb-3 text-slate-300"
                  />
                  <p className="font-medium text-slate-700">
                    No leads found
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Try changing your search or filters.
                  </p>
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead.id} className="align-top hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">
                      {lead.fullName || "Unnamed lead"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {lead.title || "No title"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {lead.email || "No email"} · Row {lead.rowNumber}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-800">
                      {lead.companyName || "Unknown company"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {lead.companyDomain || lead.industry || "—"}
                    </p>
                    <p className="mt-1 max-w-[220px] text-xs text-slate-400">
                      {lead.location || "Location unavailable"}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={lead.companyFitStatus} />
                    {lead.companyFitScore !== null && (
                      <p className="mt-1 text-xs text-slate-500">
                        Score: {lead.companyFitScore}/100
                      </p>
                    )}
                    {lead.companyFitReason && (
                      <details className="mt-2 max-w-[210px]">
                        <summary className="cursor-pointer text-xs font-medium text-violet-700">
                          View reasoning
                        </summary>
                        <p className="mt-2 whitespace-normal text-xs leading-5 text-slate-600">
                          {lead.companyFitReason}
                        </p>
                      </details>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={lead.titleFitStatus} />
                    {lead.titleFitScore !== null && (
                      <p className="mt-1 text-xs text-slate-500">
                        Score: {lead.titleFitScore}/100
                      </p>
                    )}
                    {lead.titleFitReason && (
                      <details className="mt-2 max-w-[210px]">
                        <summary className="cursor-pointer text-xs font-medium text-violet-700">
                          View reasoning
                        </summary>
                        <p className="mt-2 whitespace-normal text-xs leading-5 text-slate-600">
                          {lead.titleFitReason}
                        </p>
                      </details>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    {lead.preprocessingStatus === "rejected" ? (
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-medium text-red-700">
                          <AlertTriangle size={14} />
                          Preprocessing rejected
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {lead.preprocessingReason?.replaceAll("_", " ")}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          {lead.isPersonalEmail === null ? (
                            <Clock3 size={14} />
                          ) : lead.isPersonalEmail ? (
                            <XCircle size={14} className="text-red-500" />
                          ) : (
                            <CheckCircle2 size={14} className="text-emerald-600" />
                          )}
                          Personal email:{" "}
                          {lead.isPersonalEmail === null
                            ? "Pending"
                            : lead.isPersonalEmail
                              ? "Yes"
                              : "No"}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          {lead.isDomainMatched === null ? (
                            <Clock3 size={14} />
                          ) : lead.isDomainMatched ? (
                            <CheckCircle2 size={14} className="text-emerald-600" />
                          ) : (
                            <XCircle size={14} className="text-red-500" />
                          )}
                          Domain:{" "}
                          {lead.isDomainMatched === null
                            ? "Pending"
                            : lead.isDomainMatched
                              ? "Matched"
                              : "Mismatch"}
                        </div>
                      </div>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={lead.finalStatus} />
                    {lead.finalReason && (
                      <details className="mt-2 max-w-[190px]">
                        <summary className="cursor-pointer text-xs font-medium text-violet-700">
                          View reason
                        </summary>
                        <p className="mt-2 whitespace-normal text-xs leading-5 text-slate-600">
                          {lead.finalReason}
                        </p>
                      </details>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
        <p className="text-xs text-slate-500">
          {pagination && pagination.total > 0
            ? `Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(
                pagination.page * pagination.limit,
                pagination.total
              )} of ${pagination.total.toLocaleString()}`
            : "No results"}
        </p>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={!pagination?.hasPreviousPage || loading}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={16} />
            Previous
          </button>

          <span className="px-2 text-xs text-slate-500">
            Page {pagination?.page ?? 1} of {pagination?.totalPages ?? 1}
          </span>

          <button
            onClick={() => setPage((current) => current + 1)}
            disabled={!pagination?.hasNextPage || loading}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
