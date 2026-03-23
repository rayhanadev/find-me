import type { Metadata } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans, Merriweather } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/components/ui/tooltip";

const merriweatherHeading = Merriweather({ subsets: ["latin"], variable: "--font-heading" });
const ibmPlexSans = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-sans" });
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FindMe",
  description: "Always-on location tracking for your iPhone.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "dark h-full antialiased",
        geistSans.variable,
        geistMono.variable,
        ibmPlexSans.variable,
        merriweatherHeading.variable,
        "font-sans",
      )}
    >
      <body className="flex min-h-full flex-col">
        <TooltipProvider delayDuration={300} skipDelayDuration={0}>
          {children}
        </TooltipProvider>
      </body>
    </html>
  );
}
