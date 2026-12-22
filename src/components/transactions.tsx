"use client";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react";
import { fa, monthLabel } from "@/lib/calendar";
import {
  amountInput,
  currencyLabel,
  inputValue,
  methods,
  type Account,
  type Category,
  type Currency,
  type Entry,
  type EntryType,
} from "@/lib/shared";
import {
  Busy,
  CategoryPicker,
  Dialog,
  Empty,
  EntryAmount,
  EntryIdentity,
  ErrorBox,
  JalaliPicker,
  errorMessage,
  request,
  write,
} from "./ui";
export function EntryForm({
  entry: e,
  accounts,
  categories,
  c,
  onClose,
  done,
}: {
  entry?: Entry;
  accounts: Account[];
  categories: Category[];
  c: Currency;
  onClose: () => void;
  done: (message: string) => void;
}) {
  const [type, setType] = useState<EntryType>(e?.type || "EXPENSE");
  const [amount, setAmount] = useState(e ? inputValue(e.amount, c) : "");
  const [category, setCategory] = useState(e?.categoryId || "");
  const [date, setDate] = useState(e?.date.slice(0, 10) || "");
  const [title, setTitle] = useState(e?.title || "");
  const [desc, setDesc] = useState(e?.description || "");
  const [account, setAccount] = useState(e?.accountId || "");
  const [method, setMethod] = useState(e?.method || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    const rials = amountInput(amount, c);
    if (!(rials > 0 && rials <= 2147483647) || !category || !date) {
      setError(
        "اطلاعات را به طور کامل تکمیل کنید. مبلغ، دسته‌بندی و تاریخ الزامی‌اند.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      await write(
        e
          ? `/api/transactions/${encodeURIComponent(e.id)}`
          : "/api/transactions",
        e ? "PUT" : "POST",
        {
          title,
          description: desc,
          type,
          amount: rials,
          date,
          categoryId: category,
          accountId: account || null,
          method: method || null,
        },
      );
      done(e ? "تراکنش ویرایش شد." : "تراکنش با موفقیت ثبت شد.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={e ? "ویرایش تراکنش" : "افزودن تراکنش"}
      onClose={onClose}
      busy={busy}
      sheet
    >
      <form onSubmit={submit} className="form-stack">
        <div
          className="segmented two-options"
          aria-label="نوع تراکنش"
          role="group"
        >
          <button
            className="expense-tab"
            type="button"
            aria-pressed={type === "EXPENSE"}
            onClick={() => {
              if (type !== "EXPENSE") {
                setType("EXPENSE");
                setCategory("");
              }
            }}
          >
            <ArrowUpRight size={17} /> هزینه
          </button>
          <button
            type="button"
            aria-pressed={type === "INCOME"}
            onClick={() => {
              if (type !== "INCOME") {
                setType("INCOME");
                setCategory("");
              }
            }}
          >
            <ArrowDownLeft size={17} /> درآمد
          </button>
        </div>
        <label>
          مبلغ (عددی)
          <span className="amount-field">
            <input
              className="control"
              inputMode={c === "RIAL" ? "numeric" : "decimal"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="۰"
              maxLength={16}
            />
            <small>{currencyLabel(c)}</small>
          </span>
        </label>
        <CategoryPicker
          categories={categories.filter((x) => x.type === type)}
          value={category}
          onChange={setCategory}
        />
        <JalaliPicker value={date} onChange={setDate} />
        <label>
          عنوان (اختیاری)
          <input
            className="control"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            placeholder="مثال: خرید روزانه"
          />
        </label>
        <div className="form-grid">
          <label>
            حساب بانکی
            <select
              className="control"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
            >
              <option value="">انتخاب نشده</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            روش پرداخت
            <select
              className="control"
              value={method}
              onChange={(e) => setMethod(e.target.value as typeof method)}
            >
              <option value="">انتخاب نشده</option>
              {Object.entries(methods).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          توضیحات (اختیاری)
          <textarea
            className="control"
            rows={2}
            maxLength={1000}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="یادداشت این تراکنش"
          />
        </label>
        {error && <ErrorBox>{error}</ErrorBox>}
        <button className="btn primary full" disabled={busy}>
          <Check size={17} />
          {busy ? "در حال ذخیره…" : "ذخیره اطلاعات"}
        </button>
      </form>
    </Dialog>
  );
}
type Filters = Partial<
  Record<
    "from" | "to" | "min" | "max" | "type" | "accountId" | "method",
    string
  >
>;
function FilterSheet({
  filters,
  accounts,
  c,
  onClose,
  apply,
}: {
  filters: Filters;
  accounts: Account[];
  c: Currency;
  onClose: () => void;
  apply: (f: Filters) => void;
}) {
  const [draft, setDraft] = useState<Filters>({
    ...filters,
    min: filters.min ? inputValue(+filters.min, c) : "",
    max: filters.max ? inputValue(+filters.max, c) : "",
  });
  const [error, setError] = useState("");
  const set = (k: keyof Filters, v: string) =>
    setDraft((d) => ({ ...d, [k]: v }));
  function submit(e: FormEvent) {
    e.preventDefault();
    const l = draft.min ? amountInput(draft.min, c) : undefined,
      h = draft.max ? amountInput(draft.max, c) : undefined;
    if (
      (l !== undefined && (!Number.isFinite(l) || l > 2147483647)) ||
      (h !== undefined && (!Number.isFinite(h) || h > 2147483647)) ||
      (l !== undefined && h !== undefined && l > h) ||
      (draft.from && draft.to && draft.from > draft.to)
    ) {
      setError("بازه تاریخ یا مبلغ معتبر نیست.");
      return;
    }
    apply(
      Object.fromEntries(
        Object.entries({
          ...draft,
          min: l?.toString(),
          max: h?.toString(),
        }).filter(([, v]) => v),
      ),
    );
  }
  function chips(key: keyof Filters, values: [string, string][]) {
    return (
      <div className="chips">
        {values.map(([v, t]) => (
          <button
            className="chip"
            type="button"
            aria-pressed={draft[key] === v}
            key={v}
            onClick={() => set(key, draft[key] === v ? "" : v)}
          >
            {t}
          </button>
        ))}
      </div>
    );
  }
  return (
    <Dialog title="فیلترها" sheet onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        <details open={Boolean(filters.from || filters.to) || undefined}>
          <summary>بر اساس تاریخ</summary>
          <div className="form-grid">
            <JalaliPicker
              label="از تاریخ"
              value={draft.from || ""}
              onChange={(v) => set("from", v)}
            />
            <JalaliPicker
              label="تا تاریخ"
              value={draft.to || ""}
              onChange={(v) => set("to", v)}
            />
          </div>
        </details>
        <details open={Boolean(filters.min || filters.max) || undefined}>
          <summary>بر اساس مبلغ</summary>
          <div className="form-grid">
            <label>
              کمترین ({currencyLabel(c)})
              <input
                className="control"
                inputMode="decimal"
                value={draft.min || ""}
                onChange={(e) => set("min", e.target.value)}
              />
            </label>
            <label>
              بیشترین ({currencyLabel(c)})
              <input
                className="control"
                inputMode="decimal"
                value={draft.max || ""}
                onChange={(e) => set("max", e.target.value)}
              />
            </label>
          </div>
        </details>
        <fieldset>
          <legend>نوع تراکنش</legend>
          {chips("type", [
            ["EXPENSE", "هزینه‌ها"],
            ["INCOME", "درآمدها"],
          ])}
        </fieldset>
        <fieldset>
          <legend>حساب بانکی</legend>
          {chips(
            "accountId",
            accounts.map((a) => [a.id, a.name]),
          )}
        </fieldset>
        <fieldset>
          <legend>روش پرداخت</legend>
          {chips("method", Object.entries(methods))}
        </fieldset>
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="actions">
          <button className="btn primary">اعمال فیلترها</button>
          <button
            type="button"
            className="btn subtle"
            onClick={() => apply({})}
          >
            پاک کردن فیلترها
          </button>
        </div>
      </form>
    </Dialog>
  );
}
export function Transactions({
  months,
  current,
  revision,
  c,
  accounts,
  onEdit,
  onAdd,
  onDelete,
}: {
  months: string[];
  current: string;
  revision: number;
  c: Currency;
  accounts: Account[];
  onEdit: (e: Entry) => void;
  onAdd: () => void;
  onDelete: (e: Entry) => void;
}) {
  const [month, setMonth] = useState(current),
    [selection, setSelection] = useState<Filters>({}),
    [open, setOpen] = useState(false),
    [page, setPage] = useState(1),
    [rows, setRows] = useState<{
      items: Entry[];
      total: number;
      pages: number;
    }>(),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [loading, setLoading] = useState(true);
  const count = Object.keys(selection).length;
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const q = new URLSearchParams({
      ...selection,
      page: String(page),
      ...(month ? { month } : {}),
    });
    request<{ items: Entry[]; total: number; pages: number }>(
      `/api/transactions?${q}`,
      { signal: controller.signal },
    )
      .then((r) => {
        if (r.pages < page) setPage(r.pages);
        setRows(r);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [month, selection, page, revision, retry]);
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            <i /> ثبت و پیگیری
          </span>
          <h1>لیست تراکنش‌ها</h1>
          <p>درآمدها و هزینه‌های ثبت‌شده را مدیریت کنید.</p>
        </div>
        <button type="button" className="btn primary" onClick={onAdd}>
          <Plus size={18} /> تراکنش جدید
        </button>
      </div>
      <section className="panel transaction-panel">
        <div className="panel-head transaction-tools">
          <select
            className="control compact"
            aria-label="ماه تراکنش‌ها"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
          >
            <option value="">همه ماه‌ها</option>
            {[...new Set([current, ...months, month].filter(Boolean))].map(
              (k) => (
                <option key={k} value={k}>
                  {monthLabel(k)}
                  {k === current ? " (ماه جاری)" : ""}
                </option>
              ),
            )}
          </select>
          <button
            type="button"
            className="btn subtle"
            onClick={() => setOpen(true)}
          >
            <ListFilter size={18} /> فیلترها{" "}
            {count > 0 && (
              <span className="filter-count">{fa.format(count)}</span>
            )}
          </button>
        </div>
        {error ? (
          <>
            <ErrorBox>{error}</ErrorBox>
            <button
              className="btn subtle"
              onClick={() => setRetry((n) => n + 1)}
            >
              تلاش دوباره
            </button>
          </>
        ) : loading ? (
          <Busy />
        ) : !rows?.items.length ? (
          <Empty
            title="تراکنشی یافت نشد"
            body="یک تراکنش اضافه کنید یا فیلترها را تغییر دهید."
          />
        ) : (
          <>
            <p className="result-count">{fa.format(rows.total)} تراکنش</p>
            <div className="transaction-list">
              {rows.items.map((e) => (
                <article key={e.id} className="transaction">
                  <EntryIdentity entry={e} />
                  {e.account && (
                    <span className="account-name">{e.account.name}</span>
                  )}
                  <EntryAmount entry={e} c={c} />
                  <div className="entry-actions">
                    <button
                      type="button"
                      className="btn tiny"
                      aria-label={`ویرایش ${e.title}`}
                      onClick={() => onEdit(e)}
                    >
                      <PenLine size={14} /> ویرایش
                    </button>
                    <button
                      type="button"
                      className="btn tiny danger-text"
                      aria-label={`حذف ${e.title}`}
                      onClick={() => onDelete(e)}
                    >
                      <Trash2 size={14} /> حذف
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {rows.pages > 1 && (
              <div className="row-between pagination">
                <button
                  className="btn subtle"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronRight size={16} /> قبلی
                </button>
                <span>
                  {fa.format(page)} از {fa.format(rows.pages)}
                </span>
                <button
                  className="btn subtle"
                  disabled={page >= rows.pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  بعدی <ChevronLeft size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </section>
      {open && (
        <FilterSheet
          filters={selection}
          c={c}
          accounts={accounts}
          onClose={() => setOpen(false)}
          apply={(f) => {
            setSelection(f);
            setPage(1);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
