"use client";
import {
  ArrowLeft,
  ChartNoAxesCombined,
  ShieldCheck,
  Wallet,
  Target,
} from "lucide-react";
import Image from "next/image";
import { Brand } from "./ui";
const slides = [
  {
    art: "welcome",
    title: "امور مالی خود را به راحتی مدیریت کنید",
    copy: "درآمد، هزینه و بودجه‌های شما؛ همه در یک جای منظم.",
    label: "به ترازینو خوش آمدید",
  },
  {
    art: "budget",
    title: "بودجه‌بندی هوشمند ماهانه",
    copy: "درآمد خود را تخصیص دهید و برای هر ماه محدودیت‌های هزینه تعیین کنید.",
    label: "بودجه‌بندی",
  },
  {
    art: "report",
    title: "گزارش‌های شفاف مالی",
    copy: "در مورد درآمد، هزینه‌ها و وضعیت مالی خود دید دقیق‌تری پیدا کنید.",
    label: "گزارش‌های مالی",
  },
  {
    art: "track",
    title: "هزینه‌ها را در یک نگاه پیگیری کنید",
    copy: "پیگیری هزینه‌ها، تعیین محدودیت‌های هزینه و مشاهده گزارش‌ها؛ همه در یک جا.",
    label: "پیگیری هزینه‌ها",
  },
];
export function Onboarding({
  step,
  setStep,
  finish,
}: {
  step: number;
  setStep: (n: number) => void;
  finish: () => void;
}) {
  const slide = slides[step];
  return (
    <div className="intro">
      <header className="intro-head">
        <Brand />
        <button type="button" className="btn subtle" onClick={finish}>
          رد کردن <ArrowLeft size={16} />
        </button>
      </header>
      <main className="intro-grid" key={step}>
        <div className="intro-story">
          <span className="eyebrow">
            <i />
            {slide.label}
          </span>
          <h1>{slide.title}</h1>
          <p>{slide.copy}</p>
          <div className="intro-controls">
            <button
              type="button"
              className="btn primary"
              onClick={step === 3 ? finish : () => setStep(step + 1)}
            >
              {step === 0 ? "بزن بریم!" : step === 3 ? "شروع" : "بعدی"}
              <ArrowLeft size={19} />
            </button>
            {step > 0 && (
              <button
                type="button"
                className="btn subtle"
                onClick={() => setStep(step - 1)}
              >
                قبلی
              </button>
            )}
          </div>
          <div className="intro-dots" aria-label="مراحل معرفی">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`مرحله ${n}`}
                aria-current={step === n ? "step" : undefined}
                onClick={() => setStep(n)}
              >
                <i />
              </button>
            ))}
          </div>
        </div>
        <div className={`intro-art intro-${slide.art}`}>
          <div className="intro-orbit orbit-one" />
          <div className="intro-orbit orbit-two" />
          <i className="art-token token-up">
            <Target size={25} />
          </i>
          <i className="art-token token-down">
            <ChartNoAxesCombined size={25} />
          </i>
          <div className="art-image">
            <Image
              src={`/${slide.art}.png`}
              alt=""
              width={245}
              height={245}
              priority
              unoptimized
            />
          </div>
          <span className="art-caption">
            <Wallet size={17} /> ترازینو · همراه مالی شما
          </span>
        </div>
      </main>
      <footer className="intro-foot">
        <ShieldCheck size={17} /> مدیر مالی شخصی شما <span>ترازینو</span>
      </footer>
    </div>
  );
}
