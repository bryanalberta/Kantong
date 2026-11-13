import type { Metadata } from "next";
import { BerandaScreen } from "@/components/screens/beranda";

export const metadata: Metadata = { title: "Beranda · Kantong" };

export default function Page() {
  return <BerandaScreen />;
}
