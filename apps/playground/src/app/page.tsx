import { ClosingCtaAndFooter } from "@/components/landing/ClosingCtaAndFooter";
import { EcosystemStackSection } from "@/components/landing/EcosystemStackSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { SdkShowcaseSection } from "@/components/landing/SdkShowcaseSection";
import { WhoItsForSection } from "@/components/landing/WhoItsForSection";
import { WhyItExistsSection } from "@/components/landing/WhyItExistsSection";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#09090B]">
      <LandingNavbar />
      <main>
        <LandingHero />
        <WhyItExistsSection />
        <HowItWorksSection />
        <WhoItsForSection />
        <SdkShowcaseSection />
        <EcosystemStackSection />
        <ClosingCtaAndFooter />
      </main>
    </div>
  );
}
