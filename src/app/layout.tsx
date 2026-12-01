import type { Metadata } from "next";
import { Poppins, JetBrains_Mono } from "next/font/google";
import LiquidGlassFilter from "@/components/chrome/LiquidGlassFilter";
import RouteProgressBar from "@/components/chrome/RouteProgressBar";
import ForestAmbientBackdrop from "@/components/chrome/ForestAmbientBackdrop";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-poppins",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ARKAF EDGE — Growth Should Leave Something Good Behind",
  description:
    "ARKAF Edge is a growth and creative partner for ambitious businesses building what comes next. Strategy, marketing, creativity, performance and technology connected.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="bg-[#031916] text-white antialiased selection:bg-[#14f884] selection:text-[#031916] overflow-x-clip">
        <ForestAmbientBackdrop />
        <RouteProgressBar />
        <LiquidGlassFilter />
        {children}
      </body>
    </html>
  );
}
