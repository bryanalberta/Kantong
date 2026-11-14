"use client";

import { ArrowLeftRight, LogIn, RotateCcw, Sparkles, Trash2, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useUI } from "@/components/app/ui-provider";
import { ConfirmButton, FieldLabel, Stepper, TextField } from "@/components/ui/form";
import { Button, Segmented } from "@/components/ui/primitives";
import { baseIncome, formatRp } from "@/lib/money";
import { actions, useHasPersonal, type KantongView } from "@/lib/store";
import { supabaseConfigured } from "@/lib/supabase";
import { AccountSection } from "./sync-sheets";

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
