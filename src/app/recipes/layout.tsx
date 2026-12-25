import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/recipes", "จัดการสูตรอาหาร");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
