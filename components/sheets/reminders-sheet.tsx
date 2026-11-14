"use client";

import { CalendarClock, CalendarRange, Target, Wallet, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useUI } from "@/components/app/ui-provider";
import { FieldLabel, Switch } from "@/components/ui/form";
import { Ico } from "@/components/ui/icon";
import { Card, Empty, ListRow, cx } from "@/components/ui/primitives";
import { disableNotifications, enableNotifications, readNotifyState, type NotifyState } from "@/lib/notify";
import { computeReminders, type Reminder } from "@/lib/reminders";
import type { KantongView } from "@/lib/store";

const GROUP_ICON: Record<Reminder["group"], LucideIcon> = { Tagihan: CalendarClock, Amplop: Wallet, Target: Target, Bulan: CalendarRange };
const ORDER: Reminder["group"][] = ["Tagihan", "Amplop", "Bulan", "Target"];

export function reminderUrl(r: Reminder): string {
  switch (r.target.kind) {
    case "langganan":
      return "/target?tab=langganan";
    case "amplop":
      return `/amplop/${r.target.id}`;
    case "target":
      return "/target";
    case "beranda":
      return "/beranda";
  }
}

export function RemindersSheet({ view }: { view: KantongView }) {
  const router = useRouter();
  const { openSheet, closeSheet } = useUI();
  const reminders = computeReminders(view.state, view.now);
  const [notify, setNotify] = useState<NotifyState>(readNotifyState);
  const [busy, setBusy] = useState(false);

  const open = (r: Reminder) => {
    if (r.target.kind === "langganan") return openSheet({ type: "langganan", id: r.target.id });
    if (r.target.kind === "target") return openSheet({ type: "target", id: r.target.id });
    closeSheet();
    router.push(reminderUrl(r));
  };

  const toggle = async (on: boolean) => {
    setBusy(true);
    setNotify(on ? await enableNotifications() : disableNotifications());
    setBusy(false);
  };

  return (
    <>
      {reminders.length === 0 ? (
        <Card className="mt-4">
          <Empty>Semua aman. Tidak ada tagihan dekat atau amplop yang menipis.</Empty>
        </Card>
      ) : (
        ORDER.filter((g) => reminders.some((r) => r.group === g)).map((g) => (
          <div key={g}>
            <FieldLabel>{g}</FieldLabel>
            <Card>
              {reminders
                .filter((r) => r.group === g)
                .map((r) => (
                  <ListRow
                    key={r.id}
                    onClick={() => open(r)}
                    lead={
                      <span className={cx("grid size-10 flex-none place-items-center rounded-xl", r.tone === "urgent" ? "bg-merah/12 text-merah" : "bg-surface-2 text-ink")}>
                        <Ico icon={GROUP_ICON[r.group]} size={20} />
                      </span>
                    }
                    title={r.title}
                    subtitle={r.body}
                  />
                ))}
            </Card>
          </div>
        ))
      )}

      <FieldLabel>Notifikasi di perangkat ini</FieldLabel>
      <div className="rounded-lg bg-surface-2 p-4">
        <Switch
          label="Kirim pengingat penting"
          checked={notify === "on"}
          disabled={busy || notify === "unsupported" || notify === "denied"}
          onChange={toggle}
          description={
            notify === "unsupported"
              ? "Browser ini belum mendukung notifikasi. Coba pasang Kantong di layar utama HP."
              : notify === "denied"
                ? "Notifikasi diblokir. Izinkan dari pengaturan situs di browser untuk menyalakannya."
                : "Tagihan yang jatuh tempo dan amplop yang terlewati dikirim sekali sehari saat Kantong dibuka."
          }
        />
      </div>
    </>
  );
}
