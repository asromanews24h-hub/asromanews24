import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <><SiteHeader/><main className="container min-h-[60vh] py-8">{children}</main><SiteFooter/></>;
}
