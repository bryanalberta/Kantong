import type { Metadata } from "next";
import { LaporanScreen } from "@/components/screens/laporan";

export const metadata: Metadata = { title: "Laporan · Kantong" };

export default function Page() {
  return <LaporanScreen />;
}
