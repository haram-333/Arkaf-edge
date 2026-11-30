import type { Metadata } from "next";
import SmoothScroll from "@/components/chrome/SmoothScroll";
import Navbar from "@/components/chrome/Navbar";
import CustomCursor from "@/components/chrome/CustomCursor";
import ServicesFlowerSection from "@/components/sections/ServicesFlowerSection";
import ApproachWaveSection from "@/components/sections/ApproachWaveSection";
import ClientApproachSection from "@/components/sections/ClientApproachSection";
import FooterSection from "@/components/sections/FooterSection";

export const metadata: Metadata = {
  title: "What We Do — Services & Method | ARKAF Edge",
  description:
    "Connected strategy, organic growth, performance marketing, creative production, and digital technology — plus the ARKAF Method.",
};

export default function ServicesPage() {
  return (
    <SmoothScroll>
      <Navbar />
      <CustomCursor />
      <main>
        <ServicesFlowerSection />
        <ApproachWaveSection />
        <ClientApproachSection />
        <FooterSection />
      </main>
    </SmoothScroll>
  );
}
