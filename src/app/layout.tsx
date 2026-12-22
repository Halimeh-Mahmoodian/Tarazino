import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { cache, type CSSProperties, type ReactNode } from "react";
import "@fontsource-variable/vazirmatn";
import "./globals.css";
import { Workspace } from "@/components/workspace";
import { db } from "@/lib/db";
import { accents, browserThemeColor, defaultSettings } from "@/lib/shared";
import { settings } from "@/lib/validation";

export const metadata: Metadata = {
  title: "ترازینو | مدیریت مالی شخصی",
  description: "مدیریت درآمد، هزینه و بودجهٔ شخصی به زبان فارسی",
  applicationName: "ترازینو",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.png", apple: "/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default" },
};

const readSettings = cache(async () => {
  // Read at request time, not during next build (Railway volumes are runtime-only).
  await connection();
  const saved = await db.appSettings.findUnique({ where: { id: 1 } });
  return settings.safeParse(saved).data ?? defaultSettings;
});

export async function generateViewport(): Promise<Viewport> {
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: browserThemeColor(await readSettings()),
  };
}

export default async function Layout({ children }: { children: ReactNode }) {
  const initialSettings = await readSettings();
  return (
    <html
      lang="fa"
      dir="rtl"
      data-theme={initialSettings.theme.toLowerCase()}
      style={
        { "--accent": accents[initialSettings.accent][0] } as CSSProperties
      }
      suppressHydrationWarning
    >
      <body>
        {children}
        <Workspace initialSettings={initialSettings} />
      </body>
    </html>
  );
}
