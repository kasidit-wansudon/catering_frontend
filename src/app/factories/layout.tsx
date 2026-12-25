import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/factories", "แดชบอร์ดโรงครัว");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
