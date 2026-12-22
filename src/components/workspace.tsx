"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChartNoAxesCombined,
  Check,
  ChevronLeft,
  LayoutDashboard,
  ListChecks,
  Plus,
  Settings as Gear,
  Target,
  Wallet,
  X,
} from "lucide-react";
import {
  accents,
  currencyLabel,
  type Account,
  type Category,
  type Dashboard,
  type Entry,
  type Settings,
} from "@/lib/shared";
import { monthOf, today } from "@/lib/calendar";
import { About, Preferences } from "./preferences";
import { Overview, Reports } from "./overview";
import { Budgets } from "./budgets";
import { EntryForm, Transactions } from "./transactions";
import {
  Brand,
  Busy,
  Dialog,
  ErrorBox,
  errorMessage,
  request,
  write,
} from "./ui";
import { Onboarding } from "./onboarding";
const nav = [
  { href: "/", label: "داشبورد", icon: LayoutDashboard },
  { href: "/transactions", label: "تراکنش‌ها", icon: ListChecks },
  { href: "/reports", label: "گزارش‌ها", icon: ChartNoAxesCombined },
  { href: "/budgets", label: "بودجه‌بندی‌ها", icon: Target },
  { href: "/settings", label: "تنظیمات", icon: Gear },
];
const fallback: Settings = {
  currency: "TOMAN",
  theme: "LIGHT",
  accent: "green",
  language: "fa",
};
type Lookups = {
  categories: Category[];
  accounts: Account[];
  months: string[];
};
export function Workspace() {
  const path = usePathname() || "/",
    router = useRouter(),
    current = monthOf(today());
  const [intro, setIntro] = useState<number | null>(null),
    [ready, setReady] = useState(false),
    [s, setS] = useState<Settings>(fallback),
    [lookup, setLookup] = useState<Lookups>(),
    [revision, setRevision] = useState(0),
    [data, setData] = useState<Dashboard>(),
    [initialError, setInitialError] = useState(""),
    [reportError, setReportError] = useState(""),
    [reportMonth, setReportMonth] = useState(current),
    [edit, setEdit] = useState<{ entry?: Entry } | null>(null),
    [confirmation, setConfirmation] = useState<{
      url: string;
      label: string;
    } | null>(null),
    [deleting, setDeleting] = useState(false),
    [deleteError, setDeleteError] = useState(""),
    [toast, setToast] = useState("");
  const isReport = path === "/reports",
    target = isReport ? reportMonth : current;
  useEffect(() => {
    try {
      if (
        location.pathname === "/" &&
        new URLSearchParams(location.search).get("view") !== "dashboard" &&
        localStorage.getItem("rial-intro") !== "done"
      )
        setIntro(0);
    } catch {}
    setReady(true);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  useEffect(() => {
    const c = new AbortController();
    setInitialError("");
    Promise.all([
      request<Settings>("/api/settings", { signal: c.signal }),
      request<Lookups>("/api/lookups", { signal: c.signal }),
    ])
      .then(([settings, l]) => {
        setS(settings);
        setLookup(l);
      })
      .catch((e) => {
        if (!c.signal.aborted) setInitialError(errorMessage(e));
      });
    return () => c.abort();
  }, [revision]);
  useEffect(() => {
    const c = new AbortController();
    if (path !== "/" && !isReport) return;
    setReportError("");
    request<Dashboard>(`/api/dashboard?month=${target}`, { signal: c.signal })
      .then(setData)
      .catch((e) => {
        if (!c.signal.aborted) setReportError(errorMessage(e));
      });
    return () => c.abort();
  }, [target, revision, path, isReport]);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = s.theme.toLowerCase();
    const accent = accents[s.accent]?.[0] ?? "#3E8A52";
    root.style.setProperty("--accent", accent);
    let meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = accent;
  }, [s]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(timer);
  }, [toast]);
  function finish() {
    try {
      localStorage.setItem("rial-intro", "done");
    } catch {}
    setIntro(null);
    if (path !== "/") router.push("/");
  }
  function saved(m: string) {
    setEdit(null);
    setConfirmation(null);
    setToast(m);
    setRevision((r) => r + 1);
  }
  async function update(d: Partial<Settings>) {
    try {
      const settings = await write<Settings>("/api/settings", "PATCH", d);
      setS(settings);
      setToast("تنظیمات ذخیره شد.");
    } catch (e) {
      setToast(errorMessage(e));
    }
  }
  async function remove() {
    if (!confirmation) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await write(confirmation.url, "DELETE");
      saved("مورد انتخاب‌شده حذف شد.");
    } catch (e) {
      setDeleteError(errorMessage(e));
    } finally {
      setDeleting(false);
    }
  }
  const del = (route: string, id: string, label: string) => {
    setDeleteError("");
    setConfirmation({ url: `/api/${route}/${encodeURIComponent(id)}`, label });
  };
  const active = (href: string) =>
    path === href || (href === "/settings" && path === "/about");
  const routeKnown = path === "/about" || nav.some((x) => x.href === path);
  if (!routeKnown) return null;
  if (!ready) return <Busy />;
  if (intro !== null)
    return <Onboarding step={intro} setStep={setIntro} finish={finish} />;
  const monthOptions = [
    ...new Set([current, reportMonth, ...(lookup?.months || [])]),
  ]
    .sort()
    .reverse();
  function navLink(item: (typeof nav)[number]) {
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active(item.href) ? "page" : undefined}
        className={active(item.href) ? "active" : ""}
      >
        <Icon size={21} strokeWidth={1.8} />
        <span>{item.label}</span>
      </Link>
    );
  }
  const add = () => setEdit({});
  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/" aria-label="داشبورد">
          <Brand />
        </Link>
        <div className="nav-title">فضای کار</div>
        <nav aria-label="ناوبری اصلی">{nav.map(navLink)}</nav>
        <button
          className="btn primary sidebar-add"
          disabled={!lookup}
          onClick={add}
        >
          <Plus size={20} /> افزودن تراکنش
        </button>
        <div className="sidebar-foot">
          <i>
            <Wallet size={18} />
          </i>
          <div>
            <strong>کیف پول شخصی</strong>
            <small>نمایش به {currencyLabel(s.currency)}</small>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="crumbs">
            <Link href="/">فضای کار</Link>
            <ChevronLeft size={15} />
            <strong>
              {path === "/about"
                ? "درباره ما"
                : nav.find((x) => x.href === path)?.label}
            </strong>
          </div>
          <div className="mobile-brand">
            <Link href="/" aria-label="داشبورد">
              <Brand />
            </Link>
            {path !== "/" && (
              <Link
                className="icon-btn mobile-back"
                href={path === "/about" ? "/settings" : "/"}
                aria-label="بازگشت"
              >
                <ArrowRight size={20} />
              </Link>
            )}
          </div>
          <div className="top-actions">
            <span className="currency-marker">
              <Wallet size={16} />
              {currencyLabel(s.currency)}
            </span>
            <Link
              className="icon-btn"
              href="/settings"
              aria-label="تنظیمات برنامه"
            >
              <Gear size={20} />
            </Link>
          </div>
        </header>
        <main className="main" id="main-content">
          {initialError ? (
            <>
              <ErrorBox>{initialError}</ErrorBox>
              <button
                className="btn subtle"
                onClick={() => setRevision((r) => r + 1)}
              >
                تلاش دوباره
              </button>
            </>
          ) : !lookup ? (
            <Busy />
          ) : path === "/" || isReport ? (
            reportError ? (
              <>
                <ErrorBox>{reportError}</ErrorBox>
                <button
                  className="btn subtle"
                  onClick={() => setRevision((r) => r + 1)}
                >
                  تلاش دوباره
                </button>
              </>
            ) : !data || data.month !== target ? (
              <Busy />
            ) : isReport ? (
              <Reports
                data={data}
                c={s.currency}
                month={reportMonth}
                months={monthOptions}
                setMonth={setReportMonth}
              />
            ) : (
              <Overview data={data} c={s.currency} />
            )
          ) : path === "/transactions" ? (
            <Transactions
              months={lookup.months}
              current={current}
              revision={revision}
              c={s.currency}
              accounts={lookup.accounts}
              onEdit={(entry) => setEdit({ entry })}
              onAdd={add}
              onDelete={(e) => del("transactions", e.id, e.title)}
            />
          ) : path === "/budgets" ? (
            <Budgets
              current={current}
              months={lookup.months}
              revision={revision}
              c={s.currency}
              categories={lookup.categories}
              saved={saved}
              remove={(b) => del("budgets", b.id, b.category.name)}
            />
          ) : path === "/settings" ? (
            <Preferences
              settings={s}
              update={update}
              reload={() => setRevision((r) => r + 1)}
              notify={setToast}
              intro={() => setIntro(0)}
            />
          ) : (
            <About />
          )}
        </main>
      </div>
      <nav className="mobile-nav" aria-label="ناوبری پایین صفحه">
        {[nav[4], nav[3]].map(navLink)}
        <button
          className="fab"
          type="button"
          disabled={!lookup}
          aria-label="افزودن تراکنش"
          onClick={add}
        >
          <Plus size={27} />
        </button>
        {[nav[1], nav[2]].map(navLink)}
      </nav>
      {edit && lookup && (
        <EntryForm
          entry={edit.entry}
          accounts={lookup.accounts}
          categories={lookup.categories}
          c={s.currency}
          onClose={() => setEdit(null)}
          done={saved}
        />
      )}{" "}
      {confirmation && (
        <Dialog
          title="تأیید حذف"
          onClose={() => setConfirmation(null)}
          busy={deleting}
        >
          <div className="form-stack">
            <p>
              «{confirmation.label}» برای همیشه حذف خواهد شد. ادامه می‌دهید؟
            </p>
            {deleteError && <ErrorBox>{deleteError}</ErrorBox>}
            <div className="actions">
              <button
                className="btn destructive"
                onClick={remove}
                disabled={deleting}
              >
                حذف
              </button>
              <button
                className="btn subtle"
                onClick={() => setConfirmation(null)}
                disabled={deleting}
              >
                انصراف
              </button>
            </div>
          </div>
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button
            className="icon-btn"
            aria-label="بستن پیام"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
