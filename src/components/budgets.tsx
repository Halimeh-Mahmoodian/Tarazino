"use client";
import { useEffect, useState, type FormEvent } from "react";
import { CircleAlert, PenLine, Plus, Target, Trash2 } from "lucide-react";
import { fa, monthLabel, shiftMonth } from "@/lib/calendar";
import {
  amountInput,
  currencyLabel,
  inputValue,
  type Budget,
  type Category,
  type Currency,
} from "@/lib/shared";
import {
  Busy,
  CatIcon,
  CategoryPicker,
  Dialog,
  Empty,
  ErrorBox,
  Money,
  errorMessage,
  request,
  write,
} from "./ui";
export function Budgets({
  current,
  months,
  revision,
  c,
  categories,
  saved,
  remove,
}: {
  current: string;
  months: string[];
  revision: number;
  c: Currency;
  categories: Category[];
  saved: (m: string) => void;
  remove: (b: Budget) => void;
}) {
  const [month, setMonth] = useState(current),
    [data, setData] = useState<Budget[]>(),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0),
    [form, setForm] = useState<{ budget?: Budget } | null>(null);
  const available = [
    ...new Set([shiftMonth(current, 1), current, ...months, month]),
  ];
  useEffect(() => {
    const abort = new AbortController();
    setError("");
    setData(undefined);
    request<Budget[]>(`/api/budgets?month=${month}`, { signal: abort.signal })
      .then(setData)
      .catch((e) => {
        if (!abort.signal.aborted) setError(errorMessage(e));
      });
    return () => abort.abort();
  }, [month, revision, attempt]);
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            <i /> هدف‌گذاری مالی
          </span>
          <h1>بودجه‌بندی‌ها</h1>
          <p>برای هر دسته سقف تعیین کنید و میزان مصرف آن را ببینید.</p>
        </div>
        <button
          type="button"
          className="btn primary"
          onClick={() => setForm({})}
        >
          <Plus size={18} /> بودجه‌بندی جدید
        </button>
      </div>
      <div className="budget-tools">
        <span>
          <Target size={18} /> بودجه‌های دسته‌ای
        </span>
        <select
          aria-label="ماه بودجه"
          className="control compact"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        >
          {available.map((k) => (
            <option key={k} value={k}>
              {monthLabel(k)}
            </option>
          ))}
        </select>
      </div>
      {error ? (
        <>
          <ErrorBox>{error}</ErrorBox>
          <button
            className="btn subtle"
            onClick={() => setAttempt((i) => i + 1)}
          >
            تلاش دوباره
          </button>
        </>
      ) : !data ? (
        <Busy />
      ) : data.length ? (
        <div className="budget-cards">
          {data.map((b) => {
            const ratio = Math.round((b.spent / b.limit) * 100),
              warn = b.spent / b.limit >= 0.9,
              over = b.spent > b.limit;
            return (
              <article className="panel budget-card" key={b.id}>
                <div className="panel-head">
                  <div className="panel-title">
                    <CatIcon category={b.category} />
                    <div>
                      <h2>{b.category.name}</h2>
                      <p>
                        سقف: <Money n={b.limit} c={c} />
                      </p>
                    </div>
                  </div>
                  <div className="entry-actions">
                    <button
                      className="icon-btn"
                      aria-label={`ویرایش بودجه ${b.category.name}`}
                      onClick={() => setForm({ budget: b })}
                    >
                      <PenLine size={16} />
                    </button>
                    <button
                      className="icon-btn danger-text"
                      aria-label={`حذف بودجه ${b.category.name}`}
                      onClick={() => remove(b)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="budget-detail">
                  <div
                    className={`ring ${warn ? "warning-ring" : ""}`}
                    style={{
                      background: `conic-gradient(${warn ? "var(--danger)" : "var(--accent)"} ${Math.min(ratio, 100)}%, var(--line) 0)`,
                    }}
                  >
                    <span>{fa.format(ratio)}٪</span>
                  </div>
                  <div>
                    <p>
                      مصرف‌شده <Money n={b.spent} c={c} />
                    </p>
                    <p>
                      {over ? "بیش از سقف" : "باقی‌مانده"}{" "}
                      <Money n={Math.abs(b.limit - b.spent)} c={c} />
                    </p>
                  </div>
                </div>
                {warn && (
                  <p className="budget-warning">
                    <CircleAlert size={16} />
                    {over ? "عبور از سقف بودجه" : "نزدیک به سقف بودجه"}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <section className="panel">
          <Empty
            title="بودجه‌ای برای این ماه ثبت نشده"
            body="برای یک دسته هزینه سقف تعیین کنید."
          />
        </section>
      )}
      {form && (
        <BudgetForm
          budget={form.budget}
          categories={categories}
          c={c}
          month={month}
          months={available}
          onClose={() => setForm(null)}
          done={(m) => {
            setMonth(m);
            setForm(null);
            saved("بودجه با موفقیت ذخیره شد.");
          }}
        />
      )}
    </>
  );
}
function BudgetForm({
  budget: b,
  month,
  months,
  categories,
  c,
  onClose,
  done,
}: {
  budget?: Budget;
  month: string;
  months: string[];
  categories: Category[];
  c: Currency;
  onClose: () => void;
  done: (m: string) => void;
}) {
  const [k, setK] = useState(b?.month || month),
    [id, setId] = useState(b?.categoryId || ""),
    [limit, setLimit] = useState(b ? inputValue(b.limit, c) : ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    const rials = amountInput(limit, c);
    if (!id || !(rials > 0 && rials <= 2147483647)) {
      setError("دسته هزینه و مبلغ معتبر را وارد کنید.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await write(
        b ? `/api/budgets/${encodeURIComponent(b.id)}` : "/api/budgets",
        b ? "PUT" : "POST",
        { categoryId: id, month: k, limit: rials },
      );
      done(k);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={b ? "ویرایش بودجه" : "بودجه‌بندی جدید"}
      onClose={onClose}
      busy={busy}
      sheet
    >
      <form onSubmit={submit} className="form-stack">
        <CategoryPicker
          categories={categories.filter((c) => c.type === "EXPENSE")}
          value={id}
          onChange={setId}
          label="دسته هزینه"
        />
        <label>
          ماه بودجه
          <select
            className="control"
            value={k}
            onChange={(e) => setK(e.target.value)}
          >
            {months.map((k) => (
              <option key={k} value={k}>
                {monthLabel(k)}
              </option>
            ))}
          </select>
        </label>
        <label>
          سقف بودجه ({currencyLabel(c)})
          <input
            className="control"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            inputMode="decimal"
            maxLength={16}
            placeholder="۰"
          />
        </label>
        {error && <ErrorBox>{error}</ErrorBox>}
        <button className="btn primary full" disabled={busy}>
          {busy ? "در حال ذخیره…" : "ذخیره بودجه"}
        </button>
      </form>
    </Dialog>
  );
}
