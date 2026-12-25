import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/procurement/new", "ใบสั่งซื้อ");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
