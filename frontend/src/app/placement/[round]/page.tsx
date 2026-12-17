import { RoundGuideView } from '@/components/sections/RoundGuideView';

interface PlacementRoundPageProps {
  params: Promise<{ round: string }>;
}

export default async function PlacementRoundPage({ params }: PlacementRoundPageProps) {
  const { round } = await params;
  return <RoundGuideView slug={round} />;
}
