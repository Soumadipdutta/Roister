
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FileText,
  RefreshCw,
  Save,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

type Prompt = {
  id: string;
  campaignId: string;
  promptType: "company_fit" | "title_fit";
  promptText: string;
  version: number;
  isActive: boolean;
  createdAt: string;
};

export default function PromptStudio({
  campaignId,
}: {
  campaignId: string;
}) {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activeTab, setActiveTab] =
    useState<"company_fit" | "title_fit">("company_fit");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchPrompts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/campaigns/${campaignId}/prompts`,
        { cache: "no-store" }
      );

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Unable to load prompts");
      }

      setPrompts(payload.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load prompts"
      );
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    void fetchPrompts();
  }, [fetchPrompts]);

  const currentPrompt = prompts.find(
    (prompt) => prompt.promptType === activeTab
  );

  const updatePromptText = (value: string) => {
    setPrompts((previous) =>
      previous.map((prompt) =>
        prompt.promptType === activeTab
          ? { ...prompt, promptText: value }
          : prompt
      )
    );
    setMessage("");
  };

  const savePrompt = async () => {
    if (!currentPrompt) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `/api/campaigns/${campaignId}/prompts`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            promptId: currentPrompt.id,
            promptText: currentPrompt.promptText,
          }),
        }
      );

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Unable to save prompt");
      }

      setMessage("Prompt saved successfully.");
      await fetchPrompts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save prompt"
      );
    } finally {
      setSaving(false);
    }
  };

  const regeneratePrompts = async () => {
    const confirmed = window.confirm(
      "Regenerate both prompts using the uploaded ICP? This will replace the current prompt versions."
    );

    if (!confirmed) return;

    try {
      setRegenerating(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `/api/campaigns/${campaignId}/prompts/generate`,
        { method: "POST" }
      );

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "Unable to regenerate prompts");
      }

      await fetchPrompts();
      setMessage("Prompts regenerated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to regenerate prompts"
      );
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-violet-100 p-2 text-violet-700">
              <Sparkles size={19} />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              Prompt Studio
            </h2>
          </div>
          <p className="mt-2 text-sm text-slate-500">
            Review and customize the AI instructions used for lead qualification.
          </p>
        </div>

        <button
          onClick={regeneratePrompts}
          disabled={regenerating || loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-violet-200 px-4 py-2.5 text-sm font-medium text-violet-700 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {regenerating ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <RefreshCw size={16} />
          )}
          Regenerate from ICP
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200">
        <button
          onClick={() => {
            setActiveTab("company_fit");
            setMessage("");
          }}
          className={`border-b-2 px-4 py-3 text-sm font-medium transition ${
            activeTab === "company_fit"
              ? "border-violet-600 text-violet-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Company Fit
        </button>

        <button
          onClick={() => {
            setActiveTab("title_fit");
            setMessage("");
          }}
          className={`border-b-2 px-4 py-3 text-sm font-medium transition ${
            activeTab === "title_fit"
              ? "border-violet-600 text-violet-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Title Fit
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
          <Loader2 size={18} className="animate-spin" />
          Loading prompts...
        </div>
      ) : error && !currentPrompt ? (
        <div className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : currentPrompt ? (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <FileText size={16} />
              <span>
                {activeTab === "company_fit"
                  ? "Company qualification instructions"
                  : "Contact title qualification instructions"}
              </span>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              Version {currentPrompt.version}
            </span>
          </div>

          <textarea
            value={currentPrompt.promptText}
            onChange={(event) => updatePromptText(event.target.value)}
            spellCheck={false}
            className="min-h-[380px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm leading-6 text-slate-700 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
          />

          <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <span className="text-xs text-slate-400">
              {currentPrompt.promptText.length.toLocaleString()} characters
            </span>

            <button
              onClick={savePrompt}
              disabled={
                saving ||
                currentPrompt.promptText.trim().length < 100
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              Save Prompt
            </button>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center text-sm text-slate-500">
          No active prompt found for this qualification stage.
        </div>
      )}

      {message && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
          <CheckCircle2 size={16} />
          {message}
        </div>
      )}

      {error && currentPrompt && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={16} />
          {error}
        </div>
      )}
    </section>
  );
}
