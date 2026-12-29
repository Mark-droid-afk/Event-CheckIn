import { Suspense } from "react";
import Overview from "@/features/dashboard/Overview";
import { OverviewSkeleton } from "@/features/shell/Skeleton";

export default function Page() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview />
    </Suspense>
  );
}
