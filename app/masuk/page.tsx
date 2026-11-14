import type { Metadata } from "next";
import { SignIn } from "@/components/auth/sign-in";

export const metadata: Metadata = { title: "Masuk · Kantong" };

export default function Page() {
  return <SignIn />;
}
