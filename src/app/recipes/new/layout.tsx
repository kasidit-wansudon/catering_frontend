import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/recipes/new", "เพิ่มสูตรอาหารใหม่");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
