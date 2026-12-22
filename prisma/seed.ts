import { PrismaClient, EntryType, PaymentMethod, Prisma } from "@prisma/client";
import {
  asDate,
  greg,
  jal,
  monthOf,
  shiftDay,
  shiftMonth,
  monthStart,
  today,
} from "../src/lib/calendar";
const db = new PrismaClient();
const categories: Prisma.CategoryCreateManyInput[] = [
  ["food", "غذا و خوراکی", "food", "#B95D23", "essential"],
  ["ride", "رفت و آمد", "ride", "#3079AA", "essential"],
  ["clothes", "پوشاک و کفش", "clothes", "#A0527A", "wants"],
  ["shopping", "خرید", "shopping", "#8A6520", "wants"],
  ["tuition", "شهریه‌ها", "tuition", "#53709F", "essential"],
  ["fun", "تفریحات", "fun", "#7654A5", "wants"],
  ["bills", "قبوض", "bills", "#26786E", "essential"],
  ["salary", "حقوق", "salary", "#29844D", "income"],
  ["bonus", "پاداش", "bonus", "#2B8583", "income"],
  ["other", "سایر درآمدها", "salary", "#43743E", "income"],
].map(([id, name, icon, color, bucket]) => ({
  id,
  name,
  icon,
  color,
  bucket,
  type: bucket === "income" ? EntryType.INCOME : EntryType.EXPENSE,
}));
const accounts = [
  { id: "melli", name: "بانک ملی" },
  { id: "tejarat", name: "بانک تجارت" },
  { id: "sepah", name: "بانک سپه" },
];
const methods = Object.values(PaymentMethod);
const sample: [number, string, string, number][] = [
  [28, "ناهار", "food", 167000],
  [28, "اسنپ", "ride", 22000],
  [28, "دریافت حقوق", "salary", 25000000],
  [27, "خرید شلوار", "clothes", 1600000],
  [27, "پرداخت شهریه", "tuition", 800000],
  [26, "خرید تنقلات", "food", 293000],
  [25, "خرید تیشرت", "clothes", 345000],
  [25, "اسنپ", "ride", 24000],
  [24, "خرید روزانه", "shopping", 410000],
  [23, "سینما و تفریح", "fun", 1840000],
  [22, "خرید منزل", "shopping", 2875000],
  [21, "مواد غذایی", "food", 758000],
  [20, "کفش", "clothes", 135000],
  [19, "قبض و خدمات منزل", "bills", 945000],
  [18, "خرید هفتگی", "food", 1323000],
  [17, "شهریه دوره آموزشی", "tuition", 4000000],
  [16, "اجاره و هزینه‌های خانه", "bills", 3368000],
  [15, "پوشاک", "clothes", 275000],
  [14, "رفت‌وآمد", "ride", 190000],
];
function row(
  id: string,
  title: string,
  categoryId: string,
  amount: number,
  date: string,
  i: number,
): Prisma.TransactionCreateManyInput {
  return {
    id,
    title,
    categoryId,
    amount: amount * 10,
    date: asDate(date),
    type: categories.find((c) => c.id === categoryId)!.type,
    accountId: accounts[i % 3].id,
    method: methods[i % 4],
  };
}
async function main() {
  await db.$transaction(async (tx) => {
    for (const cat of categories)
      await tx.category.upsert({
        where: { id: cat.id },
        update: {},
        create: cat,
      });
    for (const acc of accounts)
      await tx.bankAccount.upsert({
        where: { id: acc.id },
        update: {},
        create: acc,
      });
    await tx.appSettings.upsert({ where: { id: 1 }, create: {}, update: {} });
    if (
      process.argv.includes("--empty") ||
      (await tx.transaction.count()) ||
      (await tx.budget.count())
    )
      return;
    const now = today(),
      current = monthOf(now),
      { jy, jm, jd } = jal(now);
    const months = new Set([current, "1403-08"]);
    const rows: Prisma.TransactionCreateManyInput[] = [];
    for (const k of months) {
      const [y, m] = k.split("-").map(Number);
      sample.forEach(([d, t, c, a], i) =>
        rows.push(
          row(
            `${k}-demo-${i}`,
            t,
            c,
            a,
            greg(y, m, k === current ? Math.max(1, jd - (28 - d)) : d),
            i,
          ),
        ),
      );
      for (let i = 1; i <= 3; i++)
        await tx.budget.create({
          data: {
            id: `${k}-budget-${i}`,
            categoryId: ["food", "fun", "shopping"][i - 1],
            limit: [45000000, 20000000, 73000000][i - 1],
            month: k,
          },
        });
    }
    const trend = new Set([
      ...Array.from({ length: 7 }, (_, i) => shiftMonth(current, i - 7)),
      ...Array.from({ length: 7 }, (_, i) => shiftMonth("1403-08", i - 7)),
    ]);
    [...trend].sort().forEach((k, i) => {
      if (months.has(k)) return;
      const base = monthStart(k),
        factor =
          ((k < current
            ? (Number(k.slice(0, 4)) * 12 + Number(k.slice(-2))) % 7
            : i) +
            7) %
          7;
      rows.push(
        row(
          `${k}-salary`,
          "دریافت حقوق",
          "salary",
          17700000 + factor * 1110000,
          shiftDay(base, 4),
          0,
        ),
      );
      rows.push(
        row(
          `${k}-food`,
          "هزینه خوراک",
          "food",
          1990000 + factor * 82000,
          shiftDay(base, 10),
          1,
        ),
      );
      rows.push(
        row(
          `${k}-bills`,
          "هزینه خانه و قبوض",
          "bills",
          11200000 + factor * 97000,
          shiftDay(base, 15),
          2,
        ),
      );
    });
    // Earlier days of the chart can belong to the previous month. Keep the visible seed realistic there too.
    if (jd < 12)
      for (let i = jd; i < 12; i++)
        rows.push(
          row(
            `recent-${i}`,
            "هزینه روزانه",
            i % 2 ? "food" : "ride",
            86000 + i * 27100,
            shiftDay(now, -i),
            i,
          ),
        );
    if (jy < 1300 || jm < 1) throw new Error("Unexpected clock");
    await tx.transaction.createMany({ data: rows });
  });
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
