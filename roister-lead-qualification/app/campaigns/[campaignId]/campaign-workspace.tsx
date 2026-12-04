
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowDownToLine,
  BriefcaseBusiness,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Upload,
  Users,
  XCircle,
} from "lucide-react";
import PromptStudio from "./prompt-studio";
import LeadsTable from "./leads-table";

type Statistics = {
  totalImported: number;
  blankEmail: number;
  malformedEmail: number;
  duplicateEmail: number;
  preprocessingRejected: number;
  remainingAfterPreprocessing: number;
  companyFit: number;
  companyNoFit: number;
  companyPending: number;
  titleFit: number;
  titleNoFit: number;
  titlePending: number;
  personalEmailDrops: number;
  domainMismatchDrops: number;
  finalQualified: number;
  finalRejected: number;
  finalPending: number;
};

type Report = {
  campaign: {
    id: string;
    name: string;
    status: string;
  };
  statistics: Statistics;
  processingComplete: boolean;
};

type Notice = {
  type: "success" | "error";
  message: string;
};

const emptyStats: Statistics = {
  totalImported: 0,
  blankEmail: 0,
  malformedEmail: 0,
  duplicateEmail: 0,
  preprocessingRejected: 0,
  remainingAfterPreprocessing: 0,
  companyFit: 0,
  companyNoFit: 0,
  companyPending: 0,
  titleFit: 0,
  titleNoFit: 0,
  titlePending: 0,
  personalEmailDrops: 0,
  domainMismatchDrops: 0,
  finalQualified: 0,
  finalRejected: 0,
  finalPending: 0,
};

export default function CampaignWorkspace({
  campaignId,
}: {
  campaignId: string;
}) {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [icpFile, setIcpFile] = useState<File | null>(null);
  const [leadsRefreshKey, setLeadsRefreshKey] = useState(0);

  const stats = report?.statistics ?? emptyStats;
  const hasImportedLeads = stats.totalImported > 0;

  const loadReport = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/campaigns/${campaignId}/report`,
        { cache: "no-store" },
      );
      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Could not load campaign report.");
      }

      setReport(payload.data);
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error ? error.message : "Could not load report.",
      });
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  async function uploadFile(file: File, endpoint: string) {
    setBusy(endpoint);
    setNotice(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `/api/campaigns/${campaignId}/${endpoint}`,
        {
          method: "POST",
          body: formData,
        },
      );

      const payload = await response.json();

if (!response.ok || !payload.success) {
  if (endpoint === "upload" && response.status === 409) {
    await loadReport();
    setCsvFile(null);
  }

  throw new Error(payload.message || "File upload failed.");
}

      setNotice({
        type: "success",
        message: payload.message || "File uploaded successfully.",
      });

      if (endpoint === "upload") setCsvFile(null);
      if (endpoint === "icp") setIcpFile(null);

      await loadReport();
      setLeadsRefreshKey((current) => current + 1);
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    } finally {
      setBusy("");
    }
  }

  async function runAction(endpoint: string, label: string) {
    setBusy(endpoint);
    setNotice(null);

    try {
      const response = await fetch(
        `/api/campaigns/${campaignId}/${endpoint}`,
        { method: "POST" },
      );

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(payload.message || `${label} failed.`);
      }

      setNotice({
        type: "success",
        message: payload.message || `${label} completed successfully.`,
      });

      await loadReport();
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? error.message : `${label} failed.`,
      });
    } finally {
      setBusy("");
    }
  }

  async function exportLeads() {
    setBusy("export");

    try {
      const response = await fetch(
        `/api/campaigns/${campaignId}/export`,
      );

      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.message || "Export failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = "qualified_leads.csv";
      anchor.click();

      URL.revokeObjectURL(url);

      setNotice({
        type: "success",
        message: "Qualified leads exported successfully.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        message: error instanceof Error ? error.message : "Export failed.",
      });
    } finally {
      setBusy("");
    }
  }

  const statCards = [
    {
      label: "Total imported",
      value: stats.totalImported,
      icon: Users,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Company fit",
      value: stats.companyFit,
      icon: BriefcaseBusiness,
      color: "text-violet-600 bg-violet-50",
    },
    {
      label: "Title fit",
      value: stats.titleFit,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Qualified leads",
      value: stats.finalQualified,
      icon: Sparkles,
      color: "text-amber-600 bg-amber-50",
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 bg-[#f7f8fc] text-sm text-slate-500">
        <Loader2 className="animate-spin" size={20} />
        Loading campaign workspace...
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7f8fc] p-6">
        <p className="text-lg font-semibold text-slate-800">
          Campaign could not be loaded
        </p>
        <p className="mt-2 text-sm text-slate-500">
          Check the campaign ID or try again.
        </p>
        <Link href="/" className="mt-4 text-sm font-semibold text-violet-600">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc] text-slate-900">
      <header className="border-b border-slate-200 bg-white px-5 py-5 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-violet-600"
          >
            <ArrowLeft size={15} /> Back to campaigns
          </Link>

          <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">
                  {report.campaign.name}
                </h1>
<span
  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
    report.campaign.status === "completed"
      ? "bg-emerald-50 text-emerald-700"
      : report.campaign.status === "processing"
        ? "bg-blue-50 text-blue-700"
        : report.campaign.status === "ready"
          ? "bg-violet-50 text-violet-700"
          : "bg-slate-100 text-slate-600"
  }`}
>
  {report.campaign.status}
</span>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                Manage files, qualification, and campaign performance.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={loadReport}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw size={15} /> Refresh
              </button>
              <button
                onClick={exportLeads}
                disabled={busy !== "" || stats.finalQualified === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
              >
                <ArrowDownToLine size={16} /> Export qualified
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8">
        {notice && (
          <div
            className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${
              notice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <div className="flex items-center gap-2">
              {notice.type === "success" ? (
                <CheckCircle2 size={18} />
              ) : (
                <XCircle size={18} />
              )}
              {notice.message}
            </div>
            <button onClick={() => setNotice(null)} aria-label="Dismiss">
              <XCircle size={17} />
            </button>
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map(({ label, value, icon: Icon, color }) => (
            <div
              key={label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <div className={`rounded-lg p-2.5 ${color}`}>
                  <Icon size={19} />
                </div>
              </div>
              <p className="mt-4 text-3xl font-bold tracking-tight">
                {value.toLocaleString()}
              </p>
            </div>
          ))}
        </section>

        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold">01. Upload campaign files</h2>
            <p className="mt-1 text-sm text-slate-500">
              Upload your prospect list and the ideal customer profile.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-emerald-50 p-3 text-emerald-600">
                  <FileSpreadsheet size={22} />
                </div>
                <div>
                  <h3 className="font-semibold">Lead list (CSV)</h3>
                  <p className="text-xs text-slate-500">
                    Upload your prospect database
                  </p>
                </div>
              </div>

             
<label
  className={`mt-5 flex min-h-32 flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
    hasImportedLeads
      ? "cursor-not-allowed border-emerald-200 bg-emerald-50/50"
      : "cursor-pointer border-slate-200 bg-slate-50/70 hover:border-violet-300 hover:bg-violet-50/30"
  }`}
>
  {hasImportedLeads ? (
    <CheckCircle2 className="text-emerald-600" size={25} />
  ) : (
    <Upload className="text-slate-400" size={23} />
  )}

  <span className="mt-2 text-sm font-semibold text-slate-700">
    {hasImportedLeads
      ? "Lead list already imported"
      : csvFile
        ? csvFile.name
        : "Choose a CSV file"}
  </span>

  <span className="mt-1 text-xs text-slate-500">
    {hasImportedLeads
      ? "Create a new campaign to import another lead list."
      : "CSV format · Maximum 10 MB"}
  </span>

  {!hasImportedLeads && (
    <input
      type="file"
      accept=".csv,text/csv"
      className="hidden"
      onChange={(event) =>
        setCsvFile(event.target.files?.[0] ?? null)
      }
    />
  )}
</label>

{hasImportedLeads && (
  <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
    <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
    <p>
      This campaign already contains leads. To prevent
      duplicate imports, CSV uploading is disabled.
    </p>
  </div>
)}

<button
  disabled={!csvFile || busy !== "" || hasImportedLeads}
  onClick={() => csvFile && uploadFile(csvFile, "upload")}
  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
>
  {busy === "upload" ? (
    <Loader2 className="animate-spin" size={17} />
  ) : hasImportedLeads ? (
    <CheckCircle2 size={17} />
  ) : (
    <Upload size={17} />
  )}

  {hasImportedLeads ? "Lead list already imported" : "Upload lead list"}
</button>

            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-rose-50 p-3 text-rose-600">
                  <FileText size={22} />
                </div>
                <div>
                  <h3 className="font-semibold">Ideal Customer Profile (PDF)</h3>
                  <p className="text-xs text-slate-500">
                    Define your target customer criteria
                  </p>
                </div>
              </div>

              <label className="mt-5 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-5 text-center transition hover:border-violet-300 hover:bg-violet-50/30">
                <Upload className="text-slate-400" size={23} />
                <span className="mt-2 text-sm font-semibold text-slate-700">
                  {icpFile ? icpFile.name : "Choose an ICP PDF"}
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  PDF format · Maximum 10 MB
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(event) =>
                    setIcpFile(event.target.files?.[0] ?? null)
                  }
                />
              </label>

              <button
                disabled={!icpFile || busy !== ""}
                onClick={() => icpFile && uploadFile(icpFile, "icp")}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy === "icp" ? (
                  <Loader2 className="animate-spin" size={17} />
                ) : (
                  <Upload size={17} />
                )}
                Upload ICP
              </button>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold">02. Qualification pipeline</h2>
            <p className="mt-1 text-sm text-slate-500">
              Run each stage in order. Each click processes one batch.
            </p>
          </div>


          <div className="grid gap-4 lg:grid-cols-3">
            {[
              {
                title: "Company fit",
                description: "Evaluate company attributes against your ICP.",
                endpoint: "qualify/company",
                pending: stats.companyPending,
                complete: stats.companyFit + stats.companyNoFit,
                total: stats.remainingAfterPreprocessing,
              },
              {
                title: "Title fit",
                description: "Evaluate job titles for company-fit leads.",
                endpoint: "qualify/title",
                pending: stats.titlePending,
                complete: stats.titleFit + stats.titleNoFit,
                total: stats.companyFit,
              },
              {
                title: "Post-qualification",
                description: "Validate emails, domains, and clean lead data.",
                endpoint: "qualify/post-checks",
                pending: stats.finalPending,
                complete: stats.finalQualified + stats.finalRejected,
                total: stats.titleFit,
              },
            ].map((stage) => (
              <div
                key={stage.endpoint}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{stage.title}</h3>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    {stage.pending} pending
                  </span>
                </div>
                <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">
                  {stage.description}
                </p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-violet-500 transition-all"
                    style={{
                      width: `${
                        stage.total > 0
                          ? Math.min(100, (stage.complete / stage.total) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-xs text-slate-400">
                  <span>{stage.complete} processed</span>
                  <span>{stage.total} total</span>
                </div>
                <button
                  disabled={
                    busy !== "" ||
                    stage.pending === 0 ||
                    (stage.endpoint === "qualify/title" &&
                      stats.companyPending > 0) ||
                    (stage.endpoint === "qualify/post-checks" &&
                      (stats.companyPending > 0 || stats.titlePending > 0))
                  }
                  onClick={() =>
                    runAction(
                      stage.endpoint,
                      ` ${stage.title} batch`,
                    )
                  }
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy === stage.endpoint ? (
                    <Loader2 className="animate-spin" size={16} />
                  ) : (
                    <Sparkles size={16} />
                  )}
                  Run next batch
                </button>
              </div>
            ))}
          </div>
        </section>

        <PromptStudio campaignId={campaignId} />
        <div className="mt-6">
            <LeadsTable
                campaignId={campaignId}
                refreshKey={leadsRefreshKey}
            />
        </div>
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-bold">03. Qualification results</h2>
            <p className="mt-1 text-sm text-slate-500">
              A breakdown of the current campaign results.
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {[
              ["Passed preprocessing", stats.remainingAfterPreprocessing],
              ["Rejected during preprocessing", stats.preprocessingRejected],
              ["Company fit", stats.companyFit],
              ["Company no fit", stats.companyNoFit],
              ["Title fit", stats.titleFit],
              ["Title no fit", stats.titleNoFit],
              ["Personal email drops", stats.personalEmailDrops],
              ["Domain mismatch drops", stats.domainMismatchDrops],
              ["Final qualified", stats.finalQualified],
              ["Final rejected", stats.finalRejected],
              ["Still pending", stats.finalPending],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 last:border-0"
              >
                <span className="text-sm text-slate-600">{label}</span>
                <span className="text-sm font-semibold tabular-nums text-slate-900">
                  {Number(value).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
