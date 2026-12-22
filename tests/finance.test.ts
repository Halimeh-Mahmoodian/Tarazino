import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dateLabel,
  greg,
  jal,
  monthOf,
  monthStart,
  shiftMonth,
} from "../src/lib/calendar";
import { amountInput, inputValue } from "../src/lib/shared";
import { backup, date, entry, query } from "../src/lib/validation";

test("Jalali leap day and year boundary round-trip", () => {
  assert.equal(greg(1403, 12, 30), "2025-03-20");
  assert.deepEqual(jal("2025-03-20"), { jy: 1403, jm: 12, jd: 30 });
  assert.throws(() => greg(1402, 12, 30));
  assert.equal(monthStart(shiftMonth("1403-12", 1)), "2025-03-21");
  assert.equal(monthOf("2025-03-21"), "1404-01");
  assert.equal(dateLabel("2025-03-21T00:00:00.000Z"), "۱۴۰۴/۰۱/۰۱");
});
test("Persian and Arabic digits preserve exact rial amounts", () => {
  assert.equal(amountInput("۱٬۲۳۴٫۵", "TOMAN"), 12345);
  assert.equal(amountInput("١٢٣", "RIAL"), 123);
  assert.equal(inputValue(12345, "TOMAN"), "1234.5");
  assert.ok(Number.isNaN(amountInput("۱٫۱۱", "TOMAN")));
  assert.ok(Number.isNaN(amountInput("۱٫۵", "RIAL")));
});
test("validation rejects invalid dates, enum values and inverted ranges", () => {
  assert.equal(date.safeParse("2025-02-29").success, false);
  assert.equal(query.safeParse({ min: "20", max: "10" }).success, false);
  assert.equal(
    query.safeParse({ from: "2025-07-01", to: "2025-01-01" }).success,
    false,
  );
  assert.equal(entry.safeParse({ amount: 0 }).success, false);
  assert.equal(backUpOk(0), false);
  assert.equal(backUpOk(1), true);
});
function backUpOk(version: number) {
  return backup.safeParse({
    version,
    categories: [],
    accounts: [],
    transactions: [],
    budgets: [],
    settings: {
      currency: "TOMAN",
      theme: "LIGHT",
      accent: "green",
      language: "fa",
    },
  }).success;
}
