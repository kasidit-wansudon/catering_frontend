import type { Metadata } from "next";

// Title, address and share card of one page. The picture is the same everywhere.
export function pageMetadata(path: string, name: string): Metadata {
  const title = `${name} · Catering Control Tower`;
  const images = ["/og-cover.png"];
  return {
    title: { absolute: title },
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, title, siteName: "Catering Control Tower", locale: "th_TH", images },
    twitter: { card: "summary_large_image", title, images },
  };
}
