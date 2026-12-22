import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { accents } from "@/lib/shared";
export const dynamic = "force-dynamic";
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let accent: keyof typeof accents = "green";
  try {
    const s = await db.appSettings.findUnique({ where: { id: 1 } });
    if (s && s.accent in accents) accent = s.accent as keyof typeof accents;
  } catch {}
  return {
    id: "/",
    name: "ترازینو | مدیریت مالی شخصی",
    short_name: "ترازینو",
    description: "مدیریت درآمد، هزینه و بودجهٔ شخصی",
    lang: "fa",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f7f8f5",
    theme_color: accents[accent][0],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
