import type { Metadata } from "next";
import SmoothScroll from "@/components/chrome/SmoothScroll";
import Navbar from "@/components/chrome/Navbar";
import CustomCursor from "@/components/chrome/CustomCursor";
import SustainabilitySection from "@/components/sections/SustainabilitySection";
import WhoWeAreSection from "@/components/sections/WhoWeAreSection";
import DiscoverWordsSection from "@/components/sections/DiscoverWordsSection";
import FactsUpcyclingSection from "@/components/sections/FactsUpcyclingSection";
import PhenomenonHorizontalSection from "@/components/sections/PhenomenonHorizontalSection";
import ImpactFoundersSection from "@/components/sections/ImpactFoundersSection";
import WhoWeBuildWithSection from "@/components/sections/WhoWeBuildWithSection";
import FooterSection from "@/components/sections/FooterSection";

export const metadata: Metadata = {
  title: "Discover ARKAF Edge — Sustainability, Philosophy & Story",
  description:
    "Explore ARKAF Edge's mission, sustainability focus, philosophy, global founders, and regenerative brand ecosystem.",
};

export default function DiscoverPage() {
  return (
    <SmoothScroll>
      <Navbar />
      <CustomCursor />
      <main>
        <SustainabilitySection />
        <WhoWeAreSection />
        <DiscoverWordsSection />
        <FactsUpcyclingSection />
        <PhenomenonHorizontalSection />
        <ImpactFoundersSection />
        <WhoWeBuildWithSection />
        <FooterSection />
      </main>
    </SmoothScroll>
  );
}
