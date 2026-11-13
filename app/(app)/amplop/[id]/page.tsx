import type { Metadata } from "next";
import { Suspense } from "react";
import { AmplopDetailScreen } from "@/components/screens/amplop-detail";
import { ScreenSkeleton } from "@/components/screens/skeleton";

export const metadata: Metadata = { title: "Amplop · Kantong" };

export default function Page() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <AmplopDetailScreen />
    </Suspense>
  );
}
