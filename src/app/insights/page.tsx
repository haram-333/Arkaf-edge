import type { Metadata } from "next";
import SmoothScroll from "@/components/chrome/SmoothScroll";
import Navbar from "@/components/chrome/Navbar";
import CustomCursor from "@/components/chrome/CustomCursor";
import { EdgeNotesSection } from "@/components/sections/InsightsContactFooter";
import FooterSection from "@/components/sections/FooterSection";

export const metadata: Metadata = {
  title: "Edge Notes — Insights | ARKAF Edge",
  description:
    "Essays and perspectives exploring brand, culture, technology, creativity, growth, nature, and human behaviour.",
};

export default function InsightsPage() {
  return (
    <SmoothScroll>
      <Navbar />
      <CustomCursor />
      <main>
        <EdgeNotesSection standalone />
        <FooterSection />
      </main>
    </SmoothScroll>
  );
}
