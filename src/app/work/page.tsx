import type { Metadata } from "next";
import SmoothScroll from "@/components/chrome/SmoothScroll";
import Navbar from "@/components/chrome/Navbar";
import CustomCursor from "@/components/chrome/CustomCursor";
import FeaturedWorkSection from "@/components/sections/FeaturedWorkSection";
import SelectedEcosystemSection from "@/components/sections/SelectedEcosystemSection";
import FooterSection from "@/components/sections/FooterSection";

export const metadata: Metadata = {
  title: "Featured Work & Ecosystem | ARKAF Edge",
  description:
    "Selected case studies, partnerships, and brand ecosystem transformations built by ARKAF Edge.",
};

export default function WorkPage() {
  return (
    <SmoothScroll>
      <Navbar />
      <CustomCursor />
      <main>
        <FeaturedWorkSection />
        <SelectedEcosystemSection />
        <FooterSection />
      </main>
    </SmoothScroll>
  );
}
