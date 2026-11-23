"use client";

import { Cloud, Mail, MailCheck, ShieldCheck, Smartphone, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FieldError, TextField } from "@/components/ui/form";
import { Ico } from "@/components/ui/icon";
import { Button, PushBar } from "@/components/ui/primitives";
import { authRedirect, getSupabase, supabaseConfigured } from "@/lib/supabase";

const BENEFITS: { icon: LucideIcon; text: string }[] = [
  { icon: Cloud, text: "Data tersimpan di akun, aman kalau HP hilang atau ganti." },
  { icon: Smartphone, text: "Buka dari HP dan laptop, isinya selalu sama." },
  { icon: ShieldCheck, text: "Hanya kamu yang bisa membaca datamu." },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignIn() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState("");
  const [googleOn, setGoogleOn] = useState(false);

  // Returning from a magic link or Google: supabase-js exchanges the code in the URL on its own.
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      if (data.session) return router.replace("/beranda");
      const params = new URLSearchParams(window.location.search + window.location.hash.replace("#", "&"));
      const message = params.get("error_description");
      if (message) setError(message.includes("expired") ? "Link masuk sudah kedaluwarsa. Minta link baru di bawah." : "Gagal masuk. Coba lagi.");
    });
    // Only offer Google when the provider is enabled in this Supabase project.
    fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "" },
    })
      .then((r) => r.json())
      .then((s: { external?: { google?: boolean } }) => setGoogleOn(!!s.external?.google))
      .catch(() => setGoogleOn(false));
    const { data } = sb.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") router.replace("/beranda");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  const sendLink = async () => {
    const sb = getSupabase();
    if (!sb) return;
    if (!EMAIL.test(email.trim())) return setError("Alamat email belum benar.");
    setBusy("email");
    setError("");
    const { error: e } = await sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: authRedirect(), shouldCreateUser: true } });
    setBusy(null);
    if (e) return setError(e.status === 429 ? "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." : "Link belum terkirim. Periksa alamat email lalu coba lagi.");
    setSent(email.trim());
  };

  const google = async () => {
    const sb = getSupabase();
    if (!sb) return;
    setBusy("google");
    setError("");
    const { error: e } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: authRedirect() } });
    if (e) {
      setBusy(null);
      setError("Masuk dengan Google belum bisa dipakai. Gunakan email dulu.");
    }
  };

  return (
    <div className="relative mx-auto min-h-dvh max-w-[440px] bg-bg sm:border-x sm:border-line">
      <main className="px-5 pb-16 pt-[calc(env(safe-area-inset-top)+20px)]">
        <PushBar title="Akun" onBack={() => (window.history.length > 1 ? router.back() : router.push("/"))} />

        {!supabaseConfigured ? (
          <>
            <h1 className="mt-4 text-[28px] font-extrabold leading-tight tracking-[-0.035em]">Akun belum tersedia</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
              Versi ini berjalan sepenuhnya di perangkatmu, tanpa akun. Semua fitur tetap bisa dipakai, dan datamu tersimpan aman di browser ini.
            </p>
            {process.env.NODE_ENV === "development" && (
              <p className="mt-4 rounded-md bg-surface-2 p-3.5 text-[13px] leading-relaxed text-ink-2">
                Untuk developer: isi <code className="font-semibold text-ink">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
                <code className="font-semibold text-ink">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> di <code className="font-semibold text-ink">.env.local</code>, lalu jalankan ulang server. Lihat docs/SUPABASE.md.
              </p>
            )}
            <Button className="mt-6" onClick={() => router.push("/beranda")}>
              Kembali ke Kantong
            </Button>
          </>
        ) : sent ? (
          <>
            <span className="mt-4 grid size-14 place-items-center rounded-2xl bg-hijau/12 text-hijau">
              <Ico icon={MailCheck} size={26} />
            </span>
            <h1 className="mt-5 text-[28px] font-extrabold leading-tight tracking-[-0.035em]">Cek email kamu</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
              Kami mengirim link masuk ke <b className="font-semibold text-ink">{sent}</b>. Buka link itu di perangkat ini untuk masuk. Link berlaku satu jam.
            </p>
            <Button variant="line" className="mt-6" onClick={() => setSent(null)}>
              Pakai email lain
            </Button>
          </>
        ) : (
          <>
            <h1 className="mt-4 text-[28px] font-extrabold leading-tight tracking-[-0.035em]">Simpan datamu di akun</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Masuk tanpa kata sandi. Kantong tetap bisa dipakai offline, lalu tersinkron saat online.</p>

            <ul className="mt-6 grid gap-3">
              {BENEFITS.map((b) => (
                <li key={b.text} className="flex items-start gap-3 text-[14px] leading-relaxed text-ink-2">
                  <span className="grid size-8 flex-none place-items-center rounded-[10px] bg-surface-2 text-ink">
                    <Ico icon={b.icon} size={17} />
                  </span>
                  <span className="pt-1">{b.text}</span>
                </li>
              ))}
            </ul>

            {googleOn ? (
              <>
                <Button variant="line" className="mt-8" disabled={!!busy} onClick={google}>
                  {busy === "google" ? "Membuka Google…" : "Lanjutkan dengan Google"}
                </Button>
                <div className="my-5 flex items-center gap-3 text-xs font-semibold text-ink-3" aria-hidden>
                  <span className="h-px flex-1 bg-line" />
                  atau
                  <span className="h-px flex-1 bg-line" />
                </div>
              </>
            ) : (
              <div className="mt-6" />
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendLink();
              }}
            >
              <TextField label="Email" value={email} onChange={(v) => {
                  setEmail(v);
                  setError("");
                }} placeholder="nama@email.com" icon={Mail} maxLength={120} />
              <FieldError>{error}</FieldError>
              <Button type="submit" disabled={!!busy}>
                {busy === "email" ? "Mengirim link…" : "Kirim link masuk"}
              </Button>
            </form>
            <p className="mt-4 text-center text-xs leading-relaxed text-ink-3">Data di mode demo tidak ikut disimpan ke akun.</p>
          </>
        )}
      </main>
    </div>
  );
}
