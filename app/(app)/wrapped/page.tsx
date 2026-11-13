import type { Metadata } from "next";
import { WrappedScreen } from "@/components/screens/wrapped";

export const metadata: Metadata = { title: "Wrapped · Kantong" };

export default function Page() {
  return <WrappedScreen />;
}
