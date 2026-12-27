import AdminPortfolioForm from "@/components/admin/portfolio/AdminPortfolioForm";

type PageProps = { params: Promise<{ id: string }> };

export default async function EditAdminPortfolioProjectPage({ params }: PageProps) {
  const { id } = await params;
  return <AdminPortfolioForm projectId={id} />;
}
