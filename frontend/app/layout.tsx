import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import AgentationWrapper from "./components/AgentationWrapper";
import ServiceWorkerReset from "./components/ServiceWorkerReset";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Majstruj — Overení remeselníci pre váš domov",
    template: "%s | Majstruj",
  },
  description:
    "Spojte sa s overenými majstrami z vášho okolia alebo získajte nové zákazky bez zbytočného čakania.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Majstruj",
  },
};

export const viewport: Viewport = {
  themeColor: "#141619",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="sk"
      className={`${plusJakartaSans.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-carbon-steel text-light-on-surface font-body selection:bg-craft-amber selection:text-on-craft-amber">
        {children}
        <ServiceWorkerReset />
        <AgentationWrapper />
      </body>
    </html>
  );
}
