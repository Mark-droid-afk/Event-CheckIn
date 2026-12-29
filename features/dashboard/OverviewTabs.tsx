"use client";
import { useSearchParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Icon from "@/features/ui/Icon";
import { Embedded } from "@/features/shell/PageHead";
import { OVERVIEW_TABS } from "@/features/shell/nav";
import { ListSkeleton } from "@/features/shell/Skeleton";

// each view is downloaded only when its tab is opened
const loading = () => <ListSkeleton />;
const VIEWS = {
  reports: dynamic(() => import("@/features/reports/ReportsPage"), { loading }),
  clearance: dynamic(() => import("@/features/clearance/Clearance"), { loading }),
  insights: dynamic(() => import("@/features/insights/Insights"), { loading }),
};

export type OverviewTab = (typeof OVERVIEW_TABS)[number]["key"];

/** The tab is kept in the address (?tab=reports) so it can be linked to and survives a refresh. */
export function useOverviewTab(): OverviewTab {
  const wanted = useSearchParams().get("tab");
  return OVERVIEW_TABS.find((t) => t.key === wanted)?.key ?? "overview";
}

export function TabBar({ tab }: { tab: OverviewTab }) {
  const router = useRouter();
  return (
    <div className="ap-filters ap-viewtabs" role="tablist">
      {OVERVIEW_TABS.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={tab === t.key}
          className={`ap-tab ${tab === t.key ? "on" : ""}`}
          onClick={() =>
            router.replace(t.key === "overview" ? "/dashboard" : `/dashboard?tab=${t.key}`, { scroll: false })
          }
        >
          <Icon name={t.icon} size={18} />
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function TabView({ tab }: { tab: Exclude<OverviewTab, "overview"> }) {
  const View = VIEWS[tab];
  return (
    <Embedded.Provider value>
      <View />
    </Embedded.Provider>
  );
}
