// Run against a freshly seeded, disposable development database.
import assert from "node:assert/strict";
const base = process.env.TEST_BASE_URL || "http://localhost:3000";
const api = async (path, { method = "GET", data, status = 200 } = {}) => {
  const r = await fetch(`${base}/api${path}`, {
    method,
    ...(data === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }),
  });
  const payload = await r.json();
  assert.equal(
    r.status,
    status,
    `${method} ${path}: ${JSON.stringify(payload)}`,
  );
  return payload;
};
const snapshot = await api("/backup");
try {
  const d = await api("/dashboard");
  assert.equal(d.balance, d.income - d.expense);
  assert.equal(d.daily.length, 12);
  assert.equal(d.weekly.length, 7);
  assert.equal(d.progress.length, 7);
  const d2 = await api("/dashboard?month=1403-08");
  assert.equal(d2.income, 250000000);
  assert.equal(d2.expense, 193700000);
  assert.deepEqual(
    d2.progress.map((r) => r.label),
    ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر"],
  );
  const t = {
    title: "آزمون یکپارچگی",
    description: "test",
    amount: 54321,
    date: d.today,
    type: "EXPENSE",
    categoryId: "food",
    accountId: "melli",
    method: "POS",
  };
  const created = await api("/transactions", {
    method: "POST",
    data: t,
    status: 201,
  });
  const item = `/transactions/${created.id}`;
  assert.equal((await api(item)).title, t.title);
  const found = await api(
    `/transactions?month=${d.month}&from=${t.date}&to=${t.date}&min=54321&max=54321&type=EXPENSE&accountId=melli&method=POS`,
  );
  assert.ok(found.items.some((x) => x.id === created.id));
  assert.equal((await api("/dashboard")).expense, d.expense + t.amount);
  await api(item, { method: "PUT", data: { ...t, amount: 64321 } });
  assert.equal((await api(item)).amount, 64321);
  await api(item, {
    method: "PUT",
    data: { ...t, type: "INCOME" },
    status: 400,
  });
  await api(item, { method: "DELETE" });
  await api(item, { status: 404 });
  const b = { categoryId: "ride", month: d.month, limit: 10000 };
  const b0 = await api("/budgets", { method: "POST", data: b, status: 201 });
  const bPath = `/budgets/${b0.id}`;
  assert.ok((await api(bPath)).spent > b.limit);
  await api("/budgets", { method: "POST", data: b, status: 409 });
  await api(bPath, { method: "PUT", data: { ...b, limit: 500000000 } });
  assert.equal((await api(bPath)).limit, 500000000);
  await api(bPath, { method: "DELETE" });
  await api("/settings", {
    method: "PATCH",
    data: { currency: "RIAL", theme: "DARK", accent: "violet" },
  });
  assert.equal((await api("/settings")).currency, "RIAL");
  const html = await fetch(`${base}/settings`).then((response) =>
    response.text(),
  );
  assert.match(html, /<meta name="theme-color" content="#46375e"/);
  assert.match(html, /<html[^>]+data-theme="dark"/);
  const manifest = await fetch(`${base}/manifest.webmanifest`).then(
    (response) => response.json(),
  );
  assert.equal(manifest.short_name, "ترازینو");
  await api("/backup", {
    method: "POST",
    data: { ...snapshot, accounts: [] },
    status: 400,
  });
  assert.equal((await api("/settings")).currency, "RIAL");
  const blocked = await fetch(`${base}/api/settings`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Sec-Fetch-Site": "cross-site",
    },
    body: "{}",
  });
  assert.equal(blocked.status, 403);
} finally {
  await api("/backup", { method: "POST", data: snapshot });
}
assert.equal((await api("/settings")).currency, snapshot.settings.currency);
console.log("API smoke tests passed; original demo database restored.");
