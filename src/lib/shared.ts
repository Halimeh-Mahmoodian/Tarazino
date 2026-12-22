import { fa, latin } from "./calendar";
export const methods = {
  POS: "کارتخوان (POS)",
  GATEWAY: "درگاه اینترنتی",
  CARD: "کارت به کارت",
  PAYA: "انتقال پایا",
} as const;
export const accents = {
  green: ["#3E8A52", "سبز"],
  teal: ["#138174", "سبزآبی"],
  blue: ["#3269AE", "آبی"],
  violet: ["#7953A5", "بنفش"],
} as const;
export type Currency = "TOMAN" | "RIAL";
export type EntryType = "EXPENSE" | "INCOME";
export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  bucket: string;
  type: EntryType;
}
export interface Account {
  id: string;
  name: string;
}
export interface Settings {
  currency: Currency;
  theme: "LIGHT" | "DARK";
  accent: keyof typeof accents;
  language: "fa";
}
export const defaultSettings: Settings = {
  currency: "TOMAN",
  theme: "LIGHT",
  accent: "green",
  language: "fa",
};

export function browserThemeColor({
  theme,
  accent,
}: Pick<Settings, "theme" | "accent">) {
  const color = accents[accent]?.[0] ?? accents.green[0];
  if (theme !== "DARK") return color;
  // Blend the selected accent into the dark canvas; browsers need a literal color.
  const canvas = [0x12, 0x1a, 0x16];
  return `#${canvas
    .map((base, index) =>
      Math.round(
        (base +
          Number.parseInt(color.slice(1 + index * 2, 3 + index * 2), 16)) /
          2,
      )
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export interface Entry {
  id: string;
  title: string;
  description: string;
  amount: number;
  type: EntryType;
  date: string;
  categoryId: string;
  category: Category;
  accountId: string | null;
  account: Account | null;
  method: keyof typeof methods | null;
}
export interface Budget {
  id: string;
  categoryId: string;
  category: Category;
  month: string;
  limit: number;
  spent: number;
}
export interface Series {
  label: string;
  expense: number;
  income: number;
  balance: number;
}
export interface Dashboard {
  today: string;
  month: string;
  expense: number;
  income: number;
  balance: number;
  daily: Series[];
  weekly: Series[];
  monthly: Series[];
  progress: Series[];
  budgetGroups: { name: string; pct: number; used: number; target: number }[];
  budgets: Budget[];
  recent: Entry[];
  ranks: { weekly: Rank[]; monthly: Rank[] };
  alert: boolean;
}
export interface Rank {
  category: Category;
  amount: number;
}
export const currencyLabel = (c: Currency) => (c === "RIAL" ? "ریال" : "تومان");
export const money = (n: number, c: Currency) =>
  fa.format(n / (c === "RIAL" ? 1 : 10));
export const amountInput = (s: string, c: Currency) => {
  const t = latin(s)
    .replace(/[٬,\s]/g, "")
    .replace("٫", ".");
  if (!(c === "RIAL" ? /^\d+$/ : /^\d+(?:\.\d)?$/).test(t)) return NaN;
  const [whole, frac = "0"] = t.split(".");
  return c === "RIAL" ? Number(whole) : Number(whole) * 10 + Number(frac);
};
export const inputValue = (n: number, c: Currency) =>
  String(n / (c === "RIAL" ? 1 : 10));
