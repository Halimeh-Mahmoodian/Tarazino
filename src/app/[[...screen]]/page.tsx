import { notFound } from "next/navigation";
const screens = ["reports", "transactions", "budgets", "settings", "about"];
export default async function Screen({
  params,
}: {
  params: Promise<{ screen?: string[] }>;
}) {
  const { screen } = await params;
  if (screen && (screen.length !== 1 || !screens.includes(screen[0])))
    notFound();
  return null;
}
