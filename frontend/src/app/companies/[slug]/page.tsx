import { CompanyDetailView } from '@/components/sections/CompanyDetailView';

interface CompanyDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CompanyDetailPage({ params }: CompanyDetailPageProps) {
  const { slug } = await params;
  return <CompanyDetailView slug={slug} />;
}
