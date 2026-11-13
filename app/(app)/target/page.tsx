import type { Metadata } from "next";
import { Suspense } from "react";
import { ScreenSkeleton } from "@/components/screens/skeleton";
import { TargetScreen } from "@/components/screens/target";

export const metadata: Metadata = { title: "Target · Kantong" };

export default function Page() {
  return (
    <Suspense fallback={<ScreenSkeleton title="Target" />}>
      <TargetScreen />
    </Suspense>
  );
}
