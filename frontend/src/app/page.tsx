
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import { HeroSection } from "@/components/landing/HeroSection";
import TrustSection from "@/components/landing/TrustSection";
import Features from "@/components/landing/Features";
import Workflow from "@/components/landing/Workflow";
import OrdersPreview from "@/components/landing/OrdersPreview";
import Pricing from "@/components/landing/Pricing";
import FinalCTA from "@/components/landing/FinalCTA";
import Footer from "@/components/landing/Footer";

// New sections to introduce
import ProblemSection from "@/components/landing/ProblemSection";
import EcosystemSection from "@/components/landing/EcosystemSection";
import WhyBombayDesk from "@/components/landing/WhyBombayDesk";

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-[var(--bg)] font-sans text-[var(--ink)] antialiased selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]">

      {/* Ambient Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -right-32 top-20 h-[520px] w-[520px] rounded-full bg-[var(--accent-soft)] opacity-45 blur-3xl" />
        <div className="absolute -left-40 top-[700px] h-[500px] w-[500px] rounded-full bg-[var(--accent-soft)] opacity-30 blur-3xl" />
      </div>

      <Navbar />

      <main>
        {/* 01 — Introduction */}
        {/* <Hero /> */}
        <HeroSection />

        {/* 02 — Restaurant problems */}
        <ProblemSection />

        {/* 03 — Product ecosystem */}
        <EcosystemSection />

        {/* 04 — Product capabilities */}
        <Features />

        {/* 05 — Interactive product experience */}
        <OrdersPreview />

        {/* 06 — Restaurant workflow */}
        <Workflow />

        {/* 07 — Why Bombay Desk */}
        <WhyBombayDesk />

        {/* 08 — Founding 50 / Pricing */}
        <Pricing />

        {/* 09 — Conversion */}
        <FinalCTA />
      </main>

      <Footer />
    </div>
  );
}
