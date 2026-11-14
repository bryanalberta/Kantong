import {
  BookOpen,
  Bus,
  Coffee,
  Coins,
  Gamepad2,
  Gift,
  HeartPulse,
  House,
  Laptop,
  MonitorPlay,
  Plane,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Smartphone,
  Utensils,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import type { ColorKey, IconKey } from "@/lib/types";

/** One stroke weight everywhere — see DESIGN.md "Ikon". */
export const STROKE = 1.7;

const CATEGORY: Record<IconKey, LucideIcon> = {
  utensils: Utensils,
  bus: Bus,
  coffee: Coffee,
  book: BookOpen,
  play: MonitorPlay,
  coins: Coins,
  laptop: Laptop,
  plane: Plane,
  shield: ShieldCheck,
  house: House,
  heart: HeartPulse,
  gift: Gift,
  shirt: Shirt,
  game: Gamepad2,
  phone: Smartphone,
  bag: ShoppingBag,
};

export function CategoryIcon({ name, size = 20, ...rest }: { name: IconKey; size?: number } & Omit<LucideProps, "ref">) {
  const Cmp = CATEGORY[name];
  return <Cmp size={size} strokeWidth={STROKE} aria-hidden {...rest} />;
}

/** Wraps any lucide icon with the house stroke weight. */
export function Ico({ icon: Cmp, size = 20, ...rest }: { icon: LucideIcon; size?: number } & Omit<LucideProps, "ref">) {
  return <Cmp size={size} strokeWidth={STROKE} aria-hidden {...rest} />;
}

export const colorVar = (c: ColorKey) => `var(--${c})`;
