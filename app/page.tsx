import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { DiscoveryWorkspace } from "@/features/discovery/components/DiscoveryWorkspace";

function DiscoveryLoadingFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 p-4 lg:p-6">
      <div className="h-24 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="h-[520px] animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
        <div className="h-[520px] animate-pulse rounded-xl border border-[#E2E8F0] bg-[#EAF1F8]" />
        <div className="h-[520px] animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <AppShell
      hideTopNavOnMobile
      mainClassName="flex w-full min-w-0 max-w-full flex-col overflow-x-hidden"
    >
      <Suspense fallback={<DiscoveryLoadingFallback />}>
        <DiscoveryWorkspace />
      </Suspense>
    </AppShell>
  );
}
