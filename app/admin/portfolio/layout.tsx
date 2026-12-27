import AdminPortfolioShell from "@/components/admin/portfolio/AdminPortfolioShell";

export default function PortfolioAdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminPortfolioShell>{children}</AdminPortfolioShell>;
}
