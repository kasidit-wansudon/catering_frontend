import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/procurement", "การจัดซื้อ");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
