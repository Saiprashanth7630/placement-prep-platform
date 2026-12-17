import { AboutSection } from '@/components/sections/AboutSection';
import { HeroSection } from '@/components/sections/HeroSection';
import { LatestPostsSection } from '@/components/sections/LatestPostsSection';
import { RoundsSection } from '@/components/sections/RoundsSection';

export default function HomePage() {
  return (
    <div>
      <HeroSection />
      <AboutSection />
      <RoundsSection />
      <LatestPostsSection />
    </div>
  );
}
