import SmoothScroll from "@/components/chrome/SmoothScroll";
import Navbar from "@/components/chrome/Navbar";
import CustomCursor from "@/components/chrome/CustomCursor";
import HeroSection from "@/components/sections/HeroSection";

export default function HomePage() {
  return (
    <SmoothScroll>
      <Navbar />
      <CustomCursor />
      <main>
        <HeroSection />
      </main>
    </SmoothScroll>
  );
}
