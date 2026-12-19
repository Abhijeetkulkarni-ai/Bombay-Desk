import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import TrustSection from "@/components/landing/TrustSection";
import Features from "@/components/landing/Features";
import Workflow from "@/components/landing/Workflow";
import OrdersPreview from "@/components/landing/OrdersPreview";
import Pricing from "@/components/landing/Pricing";
import FinalCTA from "@/components/landing/FinalCTA";
import Footer from "@/components/landing/Footer";

export default function Home() {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#f7f5ee] text-[#073b2d] antialiased selection:bg-[#c9e265] selection:text-[#073b2d]">
      {/* Ambient background */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-32 top-20 h-[520px] w-[520px] rounded-full bg-[#dfecc5] blur-3xl" />
        <div className="absolute -left-40 top-[700px] h-[500px] w-[500px] rounded-full bg-[#e9f0d9] blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: "radial-gradient(#073b2d22 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "linear-gradient(to bottom, #000 0%, transparent 55%)",
            WebkitMaskImage: "linear-gradient(to bottom, #000 0%, transparent 55%)",
          }}
        />
      </div>

      <Navbar />
      <Hero />
      <TrustSection />
      <Features />
      <Workflow />
      <OrdersPreview />
      <Pricing />
      <FinalCTA />
      <Footer />
    </main>
  );
}
