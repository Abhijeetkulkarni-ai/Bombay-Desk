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
    <main className="min-h-screen overflow-hidden bg-[#f7f5ee] text-[#073b2d]">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-32 top-20 h-[520px] w-[520px] rounded-full bg-[#dfecc5] blur-3xl" />

        <div className="absolute -left-40 top-[700px] h-[500px] w-[500px] rounded-full bg-[#e9f0d9] blur-3xl" />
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