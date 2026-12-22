"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  CircleDollarSign,
  Download,
  Globe,
  Info,
  Camera,
  Mail,
  Moon,
  Palette,
  Upload,
  Users,
  AtSign,
} from "lucide-react";
import { accents, type Settings, currencyLabel } from "@/lib/shared";
import { today } from "@/lib/calendar";
import { Dialog, ErrorBox, errorMessage, request, write } from "./ui";
type Mode = "currency" | "language" | "accent" | "backup" | null;
export function Preferences({
  settings: s,
  update,
  reload,
  notify,
  intro,
}: {
  settings: Settings;
  update: (d: Partial<Settings>) => void;
  reload: () => void;
  notify: (s: string) => void;
  intro: () => void;
}) {
  const [mode, setMode] = useState<Mode>(null),
    [file, setFile] = useState<File>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const chooser = useRef<HTMLInputElement>(null);
  function open(m: Mode) {
    setError("");
    setFile(undefined);
    setMode(m);
  }
  async function exp() {
    setBusy(true);
    setError("");
    try {
      const data = await request("/api/backup");
      const href = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = href;
      a.download = `rial-planner-${today()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      notify("فایل پشتیبان آماده شد.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function restore() {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      if (file.size > 10 * 1024 * 1024)
        throw new Error("اندازه فایل بیش از ۱۰ مگابایت است.");
      let data;
      try {
        data = JSON.parse(await file.text());
      } catch {
        throw new Error("فایل JSON معتبر نیست.");
      }
      await write("/api/backup", "POST", data);
      open(null);
      reload();
      notify("داده‌ها بازیابی شدند.");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            <i /> شخصی‌سازی برنامه
          </span>
          <h1>تنظیمات</h1>
          <p>نمایش، واحد پول و داده‌های خود را مدیریت کنید.</p>
        </div>
      </div>
      <section className="panel settings-panel">
        <h2>تنظیمات عمومی</h2>
        <button className="setting-row" onClick={() => open("currency")}>
          <i>
            <CircleDollarSign size={19} />
          </i>
          <strong>مدیریت واحد پول</strong>
          <small>{currencyLabel(s.currency)}</small>
          <ChevronLeft size={16} />
        </button>
        <button className="setting-row" onClick={() => open("language")}>
          <i>
            <Globe size={19} />
          </i>
          <strong>زبان برنامه</strong>
          <small>فارسی</small>
          <ChevronLeft size={16} />
        </button>
        <button
          className="setting-row"
          role="switch"
          aria-checked={s.theme === "DARK"}
          onClick={() =>
            update({ theme: s.theme === "DARK" ? "LIGHT" : "DARK" })
          }
        >
          <i>
            <Moon size={19} />
          </i>
          <strong>حالت تاریک / روشن</strong>
          <span className="switch" />
        </button>
        <button className="setting-row" onClick={() => open("accent")}>
          <i>
            <Palette size={19} />
          </i>
          <strong>انتخاب رنگ</strong>
          <small>{accents[s.accent][1]}</small>
          <ChevronLeft size={16} />
        </button>
        <button className="setting-row" onClick={() => open("backup")}>
          <i>
            <Download size={19} />
          </i>
          <strong>پشتیبان‌گیری و بازیابی داده‌ها</strong>
          <ChevronLeft size={16} />
        </button>
        <Link className="setting-row" href="/about">
          <i>
            <Info size={19} />
          </i>
          <strong>درباره ما و پشتیبانی</strong>
          <ChevronLeft size={16} />
        </Link>
      </section>
      <button className="text-btn replay" type="button" onClick={intro}>
        نمایش دوباره راهنمای شروع <ChevronLeft size={16} />
      </button>
      {mode && (
        <Dialog
          title={
            {
              currency: "مدیریت واحد پول",
              language: "زبان برنامه",
              accent: "انتخاب رنگ",
              backup: "پشتیبان‌گیری و بازیابی",
            }[mode]
          }
          onClose={() => open(null)}
          busy={busy}
          sheet
        >
          <div className="form-stack">
            {mode === "currency" && (
              <div className="segmented two-options">
                {(["TOMAN", "RIAL"] as const).map((c) => (
                  <button
                    key={c}
                    aria-pressed={s.currency === c}
                    onClick={() => {
                      update({ currency: c });
                      open(null);
                    }}
                  >
                    {currencyLabel(c)}
                  </button>
                ))}
              </div>
            )}
            {mode === "language" && (
              <p>
                زبان این نسخه فارسی است و همه بخش‌ها راست‌به‌چپ نمایش داده
                می‌شوند.
              </p>
            )}
            {mode === "accent" && (
              <div className="swatches">
                {Object.entries(accents).map(([k, [color, name]]) => (
                  <button
                    key={k}
                    aria-pressed={s.accent === k}
                    onClick={() => {
                      update({ accent: k as Settings["accent"] });
                      open(null);
                    }}
                  >
                    <i style={{ background: color }} />
                    {name}
                  </button>
                ))}
              </div>
            )}
            {mode === "backup" && (
              <>
                <p>
                  فایل پشتیبان شامل داده‌های مالی شماست. آن را در محل امن نگه
                  دارید.
                </p>
                <button className="btn primary" onClick={exp} disabled={busy}>
                  <Download size={17} /> دانلود JSON
                </button>
                <button
                  className="btn subtle"
                  onClick={() => chooser.current?.click()}
                  disabled={busy}
                >
                  <Upload size={17} /> انتخاب فایل برای بازیابی
                </button>
                <input
                  ref={chooser}
                  hidden
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => setFile(e.target.files?.[0])}
                />
                {file && (
                  <div className="restore-box">
                    <strong>{file.name}</strong>
                    <p>
                      بازیابی، همه داده‌های فعلی را جایگزین می‌کند. آیا مطمئن
                      هستید؟
                    </p>
                    <button
                      className="btn destructive"
                      disabled={busy}
                      onClick={restore}
                    >
                      تأیید بازیابی و جایگزینی
                    </button>
                  </div>
                )}
              </>
            )}
            {error && <ErrorBox>{error}</ErrorBox>}
          </div>
        </Dialog>
      )}
    </>
  );
}
function social(raw: string | undefined) {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}
export function About() {
  const mail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
  const links = [
    {
      name: "ایمیل",
      icon: Mail,
      url:
        mail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)
          ? `mailto:${mail}`
          : null,
    },
    {
      name: "ایکس",
      icon: AtSign,
      url: social(process.env.NEXT_PUBLIC_SUPPORT_X),
    },
    {
      name: "اینستاگرام",
      icon: Camera,
      url: social(process.env.NEXT_PUBLIC_SUPPORT_INSTAGRAM),
    },
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            <i /> اطلاعات برنامه
          </span>
          <h1>درباره ما و پشتیبانی</h1>
          <p>با ترازینو آشنا شوید.</p>
        </div>
        <Link href="/settings" className="btn subtle">
          بازگشت به تنظیمات
        </Link>
      </div>
      <section className="panel about">
        <i>
          <Users size={36} />
        </i>
        <h2>درباره ما</h2>
        <p>
          ترازینو ابزاری فارسی برای ثبت درآمد و هزینه، تعیین بودجه ماهانه و
          مشاهده گزارش‌های مالی است. با ثبت تراکنش‌ها می‌توانید دید دقیق‌تری به
          منابع درآمد و مخارج خود داشته باشید.
        </p>
        <h2>ارتباط با ما</h2>
        <div className="socials">
          {links.map(({ name, icon: Icon, url }) =>
            url ? (
              <a
                className="icon-btn"
                key={name}
                href={url}
                aria-label={name}
                rel="noreferrer"
                target={url.startsWith("https:") ? "_blank" : undefined}
              >
                <Icon size={22} />
              </a>
            ) : (
              <span
                className="icon-btn"
                key={name}
                aria-label={`${name} تنظیم نشده`}
              >
                <Icon size={22} />
              </span>
            ),
          )}
        </div>
        {!links.some((x) => x.url) && (
          <small>راه‌های تماس برای این نصب تنظیم نشده‌اند.</small>
        )}
      </section>
    </>
  );
}
