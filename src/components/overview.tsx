"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChartNoAxesCombined,
  Wallet,
  Target,
  CircleAlert,
  ShieldCheck,
  CalendarRange,
} from "lucide-react";
import { fa, monthLabel } from "@/lib/calendar";
import { type Currency, type Dashboard } from "@/lib/shared";
import { Chart, Legend } from "./charts";
import { CatIcon, Empty, EntryAmount, EntryIdentity, Money } from "./ui";
export function Overview({ data: d, c }: { data: Dashboard; c: Currency }) {
  const stats = [
    {
      title: "مانده حساب",
      amount: d.balance,
      icon: Wallet,
      klass: "balance",
      sub: "درآمد منهای هزینه",
    },
    {
      title: "مجموع درآمد",
      amount: d.income,
      icon: ArrowDownLeft,
      klass: "income",
      sub: "تمام دریافتی‌های این ماه",
    },
    {
      title: "مجموع هزینه‌ها",
      amount: d.expense,
      icon: ArrowUpRight,
      klass: "expense",
      sub: "تمام پرداخت‌های این ماه",
    },
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            <i /> نمای کلی امور مالی
          </span>
          <h1>وضعیت ماه جاری</h1>
          <p>درآمد، هزینه و بودجه‌هایتان را در یک نگاه ببینید.</p>
        </div>
        <span className="date-chip">
          <CalendarDays size={17} />
          {monthLabel(d.month)}
        </span>
      </div>
      <section className="stats" aria-label="خلاصه مالی ماه جاری">
        {stats.map(({ title, amount, icon: Icon, klass, sub }) => (
          <article key={title} className={`stat ${klass}`}>
            <div className="stat-head">
              <span>{title}</span>
              <i>
                <Icon size={20} />
              </i>
            </div>
            <Money n={amount} c={c} />
            <p>{sub}</p>
          </article>
        ))}
      </section>
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-head">
            <div className="panel-title">
              <i>
                <ChartNoAxesCombined size={20} />
              </i>
              <div>
                <h2>گزارش ۱۲ روز اخیر</h2>
                <p>مقایسه درآمد و هزینه‌های روزانه</p>
              </div>
            </div>
            <Legend />
          </div>
          <Chart
            label="نمودار درآمد و هزینه ۱۲ روز اخیر"
            kind="bar"
            data={d.daily}
            c={c}
          />
          <div className="panel-foot">
            <Link href="/reports" className="text-btn">
              گزارش‌های بیشتر <ChevronLeft size={15} />
            </Link>
          </div>
        </section>
        <section className="panel budget-preview">
          <div className="panel-head">
            <div className="panel-title">
              <i>
                <Target size={20} />
              </i>
              <div>
                <h2>بودجه‌بندی‌ها</h2>
                <p>تقسیم‌بندی بودجه ماه جاری</p>
              </div>
            </div>
            <span className="allocation-tag">
              <bdi dir="ltr">۵۰ / ۳۰ / ۲۰</bdi>
            </span>
          </div>
          <div className="allocation-list">
            {d.budgetGroups.map((g, i) => {
              const ratio =
                g.target > 0
                  ? Math.max(0, Math.min(100, (100 * g.used) / g.target))
                  : 0;
              return (
                <div className={`allocation item-${i}`} key={g.name}>
                  <div className="row-between">
                    <strong>{g.name}</strong>
                    <span>{fa.format(g.pct)}٪</span>
                  </div>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-label={g.name}
                    aria-valuenow={Math.round(ratio)}
                  >
                    <i style={{ width: `${ratio}%` }} />
                  </div>
                  <div className="row-between alloc-money">
                    <Money n={g.used} c={c} unit={false} />
                    <span>
                      از <Money n={g.target} c={c} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="panel-foot">
            <Link href="/budgets" className="text-btn">
              مشاهده بودجه‌ها <ChevronLeft size={15} />
            </Link>
          </div>
        </section>
      </div>
      <Link
        href={d.alert ? "/transactions" : "/budgets"}
        className={`notice ${d.alert ? "alert-notice" : "ok-notice"}`}
      >
        {d.alert ? <CircleAlert size={19} /> : <ShieldCheck size={19} />}
        <span>
          <strong>
            {d.alert
              ? "امروز بیشتر از حد معمول خرج می‌کنید؟"
              : "هزینه‌های امروز در محدوده معمول است"}
          </strong>
          <small>
            {d.alert
              ? "هزینه امروز از میانگین ۱۱ روز گذشته بیشتر است."
              : "با بررسی منظم بودجه، دید بهتری به مخارج خود داشته باشید."}
          </small>
        </span>
        <ChevronLeft size={18} />
      </Link>
      <section className="panel latest">
        <div className="panel-head">
          <div className="panel-title">
            <i>
              <CalendarRange size={19} />
            </i>
            <div>
              <h2>آخرین تراکنش‌ها</h2>
              <p>فعالیت‌های مالی ثبت‌شده در این ماه</p>
            </div>
          </div>
          <Link href="/transactions" className="text-btn">
            مشاهده همه <ChevronLeft size={15} />
          </Link>
        </div>
        {d.recent.length ? (
          <ul>
            {d.recent.map((e) => (
              <li key={e.id}>
                <EntryIdentity entry={e} />
                <EntryAmount entry={e} c={c} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty
            title="تراکنشی ثبت نشده"
            body="از دکمه افزودن برای ثبت اولین تراکنش استفاده کنید."
          />
        )}
      </section>
    </>
  );
}
export function Reports({
  data: d,
  c,
  month,
  months,
  setMonth,
}: {
  data: Dashboard;
  c: Currency;
  month: string;
  months: string[];
  setMonth: (s: string) => void;
}) {
  const [mode, setMode] = useState<"monthly" | "weekly">("monthly");
  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const rows = d.ranks[mode].filter((r) => r.category.type === type);
  const max = rows[0]?.amount || 1;
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            <i /> تحلیل مالی
          </span>
          <h1>گزارش‌ها و نمودارها</h1>
          <p>روند مالی و دسته‌بندی‌های پرهزینه را مقایسه کنید.</p>
        </div>
        <select
          className="control compact"
          aria-label="ماه گزارش"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        >
          {months.map((k) => (
            <option key={k} value={k}>
              {monthLabel(k)}
            </option>
          ))}
        </select>
      </div>
      <div className="dashboard-grid reports-grid">
        <section className="panel chart-panel">
          <div className="panel-head">
            <div className="panel-title">
              <i>
                <ChartNoAxesCombined size={19} />
              </i>
              <div>
                <h2>درآمد و هزینه</h2>
                <p>
                  {mode === "weekly"
                    ? "۷ روز منتهی به تاریخ گزارش"
                    : "۳۰ روز منتهی به تاریخ گزارش"}
                </p>
              </div>
            </div>
            <div className="segmented" role="group" aria-label="دوره گزارش">
              <button
                type="button"
                aria-pressed={mode === "monthly"}
                onClick={() => setMode("monthly")}
              >
                ماهانه
              </button>
              <button
                type="button"
                aria-pressed={mode === "weekly"}
                onClick={() => setMode("weekly")}
              >
                هفتگی
              </button>
            </div>
          </div>
          <Chart
            label="نمودار درآمد و هزینه دوره انتخاب‌شده"
            kind={mode === "weekly" ? "bar" : "area"}
            data={d[mode]}
            c={c}
          />
          <div className="panel-foot">
            <Legend />
          </div>
        </section>
        <section className="panel ranks">
          <div className="panel-head">
            <h2>دسته‌بندی‌ها</h2>
          </div>
          <div className="segmented" role="group" aria-label="نوع رتبه‌بندی">
            <button
              type="button"
              className="expense-tab"
              aria-pressed={type === "EXPENSE"}
              onClick={() => setType("EXPENSE")}
            >
              بالاترین هزینه‌ها
            </button>
            <button
              type="button"
              aria-pressed={type === "INCOME"}
              onClick={() => setType("INCOME")}
            >
              بالاترین درآمد
            </button>
          </div>
          {rows.length ? (
            <ul>
              {rows.map((r) => (
                <li key={r.category.id}>
                  <div className="row-between">
                    <span>
                      <CatIcon category={r.category} />
                      {r.category.name}
                    </span>
                    <Money n={r.amount} c={c} />
                  </div>
                  <div className="progress">
                    <i style={{ width: `${(100 * r.amount) / max}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty
              title="داده‌ای برای نمایش نیست"
              body="بازه یا نوع تراکنش را تغییر دهید."
            />
          )}
        </section>
      </div>
      <section className="panel chart-panel report-progress">
        <div className="panel-head">
          <div className="panel-title">
            <i>
              <ChartNoAxesCombined size={20} />
            </i>
            <div>
              <h2>پیشرفت مالی</h2>
              <p>مانده حساب در هفت ماه کامل قبل</p>
            </div>
          </div>
        </div>
        <Chart
          label="نمودار مانده در هفت ماه گذشته"
          kind="line"
          data={d.progress}
          c={c}
        />
      </section>
    </>
  );
}
