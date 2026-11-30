import type { Metadata } from "next";
import SmoothScroll from "@/components/chrome/SmoothScroll";
import Navbar from "@/components/chrome/Navbar";
import CustomCursor from "@/components/chrome/CustomCursor";
import { ContactSection } from "@/components/sections/InsightsContactFooter";
import FooterSection from "@/components/sections/FooterSection";

export const metadata: Metadata = {
  title: "Start a Project — Contact | ARKAF Edge",
  description:
    "Bring the ambition; we'll find the edge. Start a project conversation directly with ARKAF Edge.",
};

export default function ContactPage() {
  return (
    <SmoothScroll>
      <Navbar />
      <CustomCursor />
      <main>
        <ContactSection standalone />
        <FooterSection />
      </main>
    </SmoothScroll>
  );
}
