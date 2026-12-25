import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/kitchens", "ครัวปลายทาง");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
