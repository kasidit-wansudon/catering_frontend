import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/quotes/new", "สร้างใบเสนอราคา");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
