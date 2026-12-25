import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/stock", "สต็อกวัตถุดิบ");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
