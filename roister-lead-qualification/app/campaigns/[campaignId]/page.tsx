
import { Suspense } from "react";
import CampaignWorkspace from "./campaign-workspace";

async function CampaignContent({
  params,
}: {
  params: Promise<{ campaignId: string }>;
}) {
  const { campaignId } = await params;

  return <CampaignWorkspace campaignId={campaignId} />;
}

export default function CampaignPage({
  params,
}: {
  params: Promise<{ campaignId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
          Loading campaign workspace...
        </div>
      }
    >
      <CampaignContent params={params} />
    </Suspense>
  );
}
