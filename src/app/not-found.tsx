import Link from "next/link";
export default function NotFound() {
  return (
    <main className="main">
      <section className="panel empty">
        <h1>صفحه یافت نشد</h1>
        <p>این نشانی در ترازینو وجود ندارد.</p>
        <Link className="btn primary" href="/">
          بازگشت به صفحه اصلی
        </Link>
      </section>
    </main>
  );
}
