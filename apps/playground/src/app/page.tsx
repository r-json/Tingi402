import { ClosingCtaAndFooter } from "@/components/landing/ClosingCtaAndFooter";
import { DeveloperExperienceSection } from "@/components/landing/DeveloperExperienceSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { WhyItExistsSection } from "@/components/landing/WhyItExistsSection";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#0A0A0A]">
      <LandingNavbar />
      <main>
        <LandingHero />
        <WhyItExistsSection />
        <HowItWorksSection />
        <DeveloperExperienceSection />
      </main>
      <ClosingCtaAndFooter />
    </div>
  );
}
