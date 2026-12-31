import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Providers from "@/components/providers/Providers";
import { AiChatProvider } from "@/components/ai/AiChatWidget";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: {
    default: "PrimeDoc — Find Trusted Healthcare Specialists",
    template: "%s | PrimeDoc",
  },
  description:
    "PrimeDoc helps you discover trusted specialists, compare clear consultation fees, and book in-person or online appointments with confidence.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Providers>
          <AiChatProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </AiChatProvider>
        </Providers>
      </body>
    </html>
  );
}
