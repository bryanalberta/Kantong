import type { Metadata } from "next";
import { Onboarding } from "@/components/onboarding/onboarding";

export const metadata: Metadata = { title: "Mulai · Kantong" };

export default function Page() {
  return <Onboarding />;
}
