"use client";

import { ArrowLeftRight, Download, LogIn, RotateCcw, Sparkles, Trash2, Upload, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useUI } from "@/components/app/ui-provider";
import { ConfirmButton, FieldError, FieldLabel, Stepper, TextField } from "@/components/ui/form";
import { Button, Segmented } from "@/components/ui/primitives";
import { backupJson, backupName, parseBackup } from "@/lib/backup";
import { baseIncome, formatRp } from "@/lib/money";
import { actions, useHasPersonal, type KantongView } from "@/lib/store";
import { supabaseConfigured } from "@/lib/supabase";
import { AccountSection } from "./sync-sheets";

/** Save personal data to a file, or bring it back from one. */
function BackupSection({ view }: { view: KantongView }) {
  const { state } = view;
  const { closeSheet, showToast } = useUI();
  const picker = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const personal = state.mode === "pribadi";

  const download = () => {
    const now = new Date();
    const url = URL.createObjectURL(new Blob([backupJson(state, now)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: backupName(now) });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Cadangan diunduh");
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    const next = parseBackup(await file.text());
    if (!next) return setError("File ini bukan cadangan Kantong yang utuh. Data kamu tidak diubah.");
    const undo = actions.restore(next);
    closeSheet();
    showToast(`Cadangan dipulihkan, ${next.transactions.length} transaksi`, personal ? undo : undefined);
  };

  return (
    <>
      <FieldLabel>Cadangan</FieldLabel>
      <p className="mb-3 text-[13.5px] leading-relaxed text-ink-2">
        {personal ? "Simpan salinan datamu sebagai file. Berguna sebelum ganti HP atau membersihkan browser." : "Punya file cadangan Kantong dari perangkat lain? Pulihkan di sini."}
      </p>
      <div className={personal ? "grid grid-cols-2 gap-2.5" : "grid"}>
        {personal && (
          <Button variant="line" icon={Download} onClick={download}>
            Unduh
          </Button>
        )}
        <Button variant="line" icon={Upload} onClick={() => picker.current?.click()}>
          Pulihkan
        </Button>
      </div>
      <input
        ref={picker}
        type="file"
        accept="application/json,.json"
        hidden
        aria-label="Pilih file cadangan"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void restore(file);
        }}
      />
      {error && <FieldError>{error}</FieldError>}
    </>
  );
}

type Theme = "light" | "dark" | "system";
function readTheme(): Theme {
  try {
    const t = localStorage.getItem("kantong:theme");
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function ProfileSheet({ view }: { view: KantongView }) {
  const { state } = view;
  const router = useRouter();
  const { closeSheet, showToast } = useUI();
  const hasPersonal = useHasPersonal();
  const demo = state.mode === "demo";
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [name, setName] = useState(state.profile.name);
  const [payday, setPayday] = useState(state.profile.payday);
  const dirty = name.trim() !== state.profile.name || payday !== state.profile.payday;

  const applyTheme = (t: Theme) => {
    setTheme(t);
    try {
      if (t === "system") localStorage.removeItem("kantong:theme");
      else localStorage.setItem("kantong:theme", t);
    } catch {}
    if (t === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
  };

  const saveProfile = () => {
    const undo = actions.updateProfile({ name: name.trim() || state.profile.name, payday });
    showToast("Profil diperbarui", undo);
  };

  const go = (path: string) => {
    closeSheet();
    router.push(path);
  };

  return (
    <>
      <div className="mt-4 flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-full bg-ink text-base font-bold text-bg">{state.profile.name[0]}</span>
        <span className="leading-tight">
          <b className="block text-base font-bold">{state.profile.name}</b>
          <small className="text-[13px] font-medium text-ink-2">
            {demo ? "Data contoh" : "Data pribadi"}, uang bulanan {formatRp(baseIncome(state))}
          </small>
        </span>
      </div>

      {!demo && (
        <>
          <TextField label="Nama" value={name} onChange={setName} icon={UserRound} />
          <Stepper label="Tanggal kiriman atau gajian" value={payday} onChange={setPayday} min={1} max={31} format={(v) => `Tanggal ${v}`} />
          {dirty && (
            <Button className="mt-3" onClick={saveProfile}>
              Simpan profil
            </Button>
          )}
        </>
      )}

      {!demo && <AccountSection />}
      {(!demo || !hasPersonal) && <BackupSection view={view} />}

      <FieldLabel>Tema</FieldLabel>
      <Segmented<Theme>
        value={theme}
        onChange={applyTheme}
        options={[
          { value: "light", label: "Terang" },
          { value: "dark", label: "Gelap" },
          { value: "system", label: "Ikuti sistem" },
        ]}
      />

      <FieldLabel>{demo ? "Mode demo" : "Data di perangkat ini"}</FieldLabel>
      <p className="mb-3 text-[13.5px] leading-relaxed text-ink-2">
        {demo
          ? "Kamu sedang melihat data contoh. Data pribadimu disimpan terpisah dan tidak akan tertimpa."
          : "Semua data tersimpan di perangkat ini. Mode demo memakai data terpisah, jadi aman untuk dicoba."}
      </p>
      <div className="grid gap-2.5">
        {demo ? (
          <>
            {hasPersonal ? (
              <Button
                icon={ArrowLeftRight}
                onClick={() => {
                  actions.switchMode("pribadi");
                  go("/beranda");
                }}
              >
                Buka data pribadi
              </Button>
            ) : (
              <Button icon={Sparkles} onClick={() => go("/mulai")}>
                Mulai pakai sendiri
              </Button>
            )}
            {supabaseConfigured && (
              <Button variant="line" icon={LogIn} onClick={() => go("/masuk")}>
                Sudah punya akun? Masuk
              </Button>
            )}
            <ConfirmButton
              icon={RotateCcw}
              label="Atur ulang data contoh"
              confirmLabel="Ketuk lagi untuk membuat ulang"
              onConfirm={() => {
                actions.resetDemo();
                closeSheet();
                showToast("Data contoh dibuat ulang");
              }}
            />
          </>
        ) : (
          <>
            <Button
              variant="line"
              icon={ArrowLeftRight}
              onClick={() => {
                actions.switchMode("demo");
                go("/beranda");
              }}
            >
              Lihat mode demo
            </Button>
            <ConfirmButton
              icon={Trash2}
              label="Hapus data pribadi"
              confirmLabel="Ketuk lagi, data tidak bisa dikembalikan"
              onConfirm={() => {
                actions.deletePersonal();
                closeSheet();
                router.push("/");
              }}
            />
          </>
        )}
      </div>
    </>
  );
}
