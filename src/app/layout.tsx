import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { HealthProvider } from "@/lib/health-context";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Vitality — Food & Health Tracker",
  description:
    "Photograph meals for AI portion and calorie estimates. Track water, weight, activity, sleep, and sync with Apple Health.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${fraunces.variable} ${outfit.variable} antialiased`}>
        <HealthProvider>
          <AppShell>{children}</AppShell>
        </HealthProvider>
      </body>
    </html>
  );
}
