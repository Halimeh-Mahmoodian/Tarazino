import {
  isValidJalaaliDate,
  jalaaliMonthLength,
  toGregorian,
  toJalaali,
} from "jalaali-js";
export { jalaaliMonthLength };
export const monthNames = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];
export const fa = new Intl.NumberFormat("fa-IR");
export const latin = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (c) =>
    String(c.charCodeAt(0) - (c >= "۰" ? 1776 : 1632)),
  );
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const asDate = (s: string) => new Date(`${s}T00:00:00.000Z`);
export function today() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"]
    .map((t) => parts.find((p) => p.type === t)?.value)
    .join("-");
}
export function jal(s: string) {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return toJalaali(y, m, d);
}
export function greg(y: number, m: number, d: number) {
  if (!isValidJalaaliDate(y, m, d)) throw new Error("تاریخ شمسی معتبر نیست.");
  const { gy, gm, gd } = toGregorian(y, m, d);
  return iso(new Date(Date.UTC(gy, gm - 1, gd)));
}
export function shiftDay(s: string, n: number) {
  const d = asDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}
export function monthKey(y: number, m: number) {
  return `${y}-${String(m).padStart(2, "0")}`;
}
export function monthOf(s: string) {
  const { jy, jm } = jal(s);
  return monthKey(jy, jm);
}
export function shiftMonth(k: string, n: number) {
  const [y, m] = k.split("-").map(Number);
  const i = y * 12 + m - 1 + n;
  return monthKey(Math.floor(i / 12), (((i % 12) + 12) % 12) + 1);
}
export function monthStart(k: string) {
  const [y, m] = k.split("-").map(Number);
  return greg(y, m, 1);
}
export function monthLabel(k: string) {
  const [y, m] = k.split("-").map(Number);
  return `${monthNames[m - 1]} ${fa.format(y).replace("٬", "")}`;
}
export function dayLabel(s: string) {
  const { jm, jd } = jal(s);
  return `${fa.format(jd)} ${monthNames[jm - 1]}`;
}
export function dateLabel(s: string) {
  const { jy, jm, jd } = jal(s);
  return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`.replace(
    /\d/g,
    (c) => "۰۱۲۳۴۵۶۷۸۹"[+c],
  );
}
