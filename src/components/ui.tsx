"use client";
import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleDollarSign,
  GraduationCap,
  Receipt,
  Shirt,
  ShoppingBag,
  Ticket,
  Utensils,
  Car,
  Gift,
  Wallet,
  X,
  Check,
} from "lucide-react";
import {
  dateLabel,
  fa,
  greg,
  jal,
  jalaaliMonthLength,
  monthNames,
  today,
  asDate,
} from "@/lib/calendar";
import {
  money,
  currencyLabel,
  type Category,
  type Currency,
  type Entry,
} from "@/lib/shared";
export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw new Error(
      data?.error || "ارتباط با سرور برقرار نشد. دوباره تلاش کنید.",
    );
  return data as T;
}
export function write<T>(url: string, method: string, data?: unknown) {
  return request<T>(url, {
    method,
    ...(data === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }),
  });
}
export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "مشکلی پیش آمد.";
export function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div className="error" role="alert">
      <CircleAlert size={18} />
      <span>{children}</span>
    </div>
  );
}
export function Busy() {
  return (
    <div className="loading" role="status">
      <i />
      در حال بارگذاری…
    </div>
  );
}
export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty">
      <Receipt size={30} />
      <strong>{title}</strong>
      <span>{body}</span>
    </div>
  );
}
export function Brand() {
  return (
    <span className="brand">
      <Image
        className="brand-icon"
        src="/icon-192.png"
        alt=""
        width={45}
        height={45}
        unoptimized
      />
      <span>
        ترازینو
        <small>مدیریت مالی شخصی</small>
      </span>
    </span>
  );
}
const iconMap = {
  food: Utensils,
  ride: Car,
  clothes: Shirt,
  shopping: ShoppingBag,
  tuition: GraduationCap,
  fun: Ticket,
  bills: Receipt,
  salary: CircleDollarSign,
  bonus: Gift,
};
export function CatIcon({ category }: { category: Category }) {
  const Icon = iconMap[category.icon as keyof typeof iconMap] || Wallet;
  return (
    <span
      className="cat-icon"
      style={{ "--cat": category.color } as CSSProperties}
    >
      <Icon size={18} strokeWidth={1.8} />
    </span>
  );
}
export function Money({
  n,
  c,
  signed = false,
  unit = true,
}: {
  n: number;
  c: Currency;
  signed?: boolean;
  unit?: boolean;
}) {
  return (
    <span className="money">
      <bdi dir="ltr">
        {signed && n > 0 ? "+" : ""}
        {money(n, c)}
      </bdi>
      {unit && <small>{currencyLabel(c)}</small>}
    </span>
  );
}
export function EntryIdentity({ entry: e }: { entry: Entry }) {
  return (
    <div className="entry-identity">
      <CatIcon category={e.category} />
      <div>
        <strong>{e.title}</strong>
        <small>
          {e.category.name} <span>·</span>{" "}
          <bdi dir="ltr">{dateLabel(e.date)}</bdi>
        </small>
      </div>
    </div>
  );
}
export function EntryAmount({ entry: e, c }: { entry: Entry; c: Currency }) {
  const positive = e.type === "INCOME";
  const Icon = positive ? ArrowDownLeft : ArrowUpRight;
  return (
    <span className={`entry-amount ${positive ? "positive" : ""}`}>
      <Money n={positive ? e.amount : -e.amount} c={c} signed />
      <Icon size={14} />
    </span>
  );
}
export function Dialog({
  title,
  children,
  onClose,
  sheet = false,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  sheet?: boolean;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el?.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className={`dialog ${sheet ? "sheet" : ""}`}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (!busy && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-content">
        {sheet && <span className="sheet-grip" />}
        <div className="dialog-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="بستن"
            onClick={onClose}
            disabled={busy}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function JalaliPicker({
  value,
  onChange,
  label = "انتخاب تاریخ",
}: {
  value: string;
  onChange: (s: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => jal(value || today()));
  const { jy, jm } = cursor;
  function step(n: number) {
    let y = jy,
      m = jm + n;
    if (m === 0) {
      m = 12;
      y--;
    }
    if (m === 13) {
      m = 1;
      y++;
    }
    if (y >= 1400 && y <= 1478) setCursor({ ...cursor, jy: y, jm: m });
  }
  const offset = (asDate(greg(jy, jm, 1)).getUTCDay() + 1) % 7;
  return (
    <div className="date-picker">
      <span className="field-label">{label}</span>
      <button
        type="button"
        className="control date-trigger"
        aria-expanded={open}
        onClick={() => {
          if (!open) setCursor(jal(value || today()));
          setOpen(!open);
        }}
      >
        <span>
          {value ? (
            <bdi dir="ltr">{dateLabel(value)}</bdi>
          ) : (
            "تاریخ را انتخاب کنید"
          )}
        </span>
        <CalendarDays size={17} />
      </button>
      {open && (
        <div className="calendar">
          <div className="calendar-head">
            <button
              type="button"
              className="icon-btn"
              aria-label="ماه قبل"
              onClick={() => step(-1)}
            >
              <ChevronRight size={17} />
            </button>
            <select
              aria-label="ماه"
              value={jm}
              onChange={(e) => setCursor({ ...cursor, jm: +e.target.value })}
            >
              {monthNames.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
            <select
              aria-label="سال"
              value={jy}
              onChange={(e) => setCursor({ ...cursor, jy: +e.target.value })}
            >
              {Array.from({ length: 79 }, (_, i) => 1400 + i).map((y) => (
                <option key={y} value={y}>
                  {fa.format(y).replace("٬", "")}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="icon-btn"
              aria-label="ماه بعد"
              onClick={() => step(1)}
            >
              <ChevronLeft size={17} />
            </button>
          </div>
          <div className="calendar-grid">
            {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((s) => (
              <small key={s}>{s}</small>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: jalaaliMonthLength(jy, jm) }, (_, i) => {
              const date = greg(jy, jm, i + 1);
              return (
                <button
                  type="button"
                  key={date}
                  aria-pressed={value === date}
                  aria-label={dateLabel(date)}
                  onClick={() => {
                    onChange(date);
                    setOpen(false);
                  }}
                >
                  {fa.format(i + 1)}
                </button>
              );
            })}
          </div>
          <div className="row-between">
            <button
              type="button"
              className="text-btn"
              onClick={() => {
                onChange(today());
                setOpen(false);
              }}
            >
              امروز
            </button>
            {value && (
              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
              >
                پاک کردن
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
export function CategoryPicker({
  label = "دسته‌بندی",
  categories,
  value,
  onChange,
}: {
  label?: string;
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = categories.find((c) => c.id === value);
  return (
    <div>
      <span className="field-label">{label}</span>
      <button
        type="button"
        className="control date-trigger"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>{selected?.name || "انتخاب دسته‌بندی"}</span>
        <ChevronLeft className={open ? "rotate-90" : "-rotate-90"} size={16} />
      </button>
      {open && (
        <div className="category-options" role="group" aria-label={label}>
          {categories.length ? (
            categories.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={value === c.id}
                onClick={() => {
                  onChange(c.id);
                  setOpen(false);
                }}
              >
                <CatIcon category={c} />
                <span>{c.name}</span>
                {value === c.id && <Check size={18} />}
              </button>
            ))
          ) : (
            <p>دسته‌ای برای این نوع تراکنش موجود نیست.</p>
          )}
        </div>
      )}
    </div>
  );
}
