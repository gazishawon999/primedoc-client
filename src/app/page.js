import Hero from "@/components/home/Hero";
import FeaturedDoctors from "@/components/home/FeaturedDoctors";
import Departments from "@/components/home/Departments";
import HowItWorks from "@/components/home/HowItWorks";
import TrustSection from "@/components/home/TrustSection";
import Testimonials from "@/components/home/Testimonials";
import FinalCta from "@/components/home/FinalCta";

export default function Home() {
  return (
    <>
      <Hero />
      <FeaturedDoctors />
      <Departments />
      <HowItWorks />
      <TrustSection />
      <Testimonials />
      <FinalCta />
    </>
  );
}
