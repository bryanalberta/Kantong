import type { Metadata } from "next";
import { RiwayatScreen } from "@/components/screens/riwayat";

export const metadata: Metadata = { title: "Riwayat · Kantong" };

export default function Page() {
  return <RiwayatScreen />;
}
