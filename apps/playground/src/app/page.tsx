import { ClosingCtaAndFooter } from "@/components/landing/ClosingCtaAndFooter";
import { EcosystemStackSection } from "@/components/landing/EcosystemStackSection";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { PrimitivesBentoSection } from "@/components/landing/PrimitivesBentoSection";
import { SdkShowcaseSection } from "@/components/landing/SdkShowcaseSection";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#09090B]">
      <LandingNavbar />
      <main>
        <LandingHero />
        <PrimitivesBentoSection />
        <EcosystemStackSection />
        <SdkShowcaseSection />
        <ClosingCtaAndFooter />
      </main>
    </div>
  );
}
