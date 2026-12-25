import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/pricing", "ราคาและต้นทุนวัตถุดิบ");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
