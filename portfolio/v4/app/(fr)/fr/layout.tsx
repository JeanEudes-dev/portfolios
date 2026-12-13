import Document from "@/components/Document";
import { buildMetadata } from "@/lib/metadata";

export { viewport } from "@/lib/metadata";
export const metadata = buildMetadata("fr");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang="fr">{children}</Document>;
}
