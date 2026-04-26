import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { AuthSessionProvider } from "@/components/auth/session-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Ummah Jobs",
    template: "%s · Ummah Jobs",
  },
  description:
    "Ummah Jobs connects job seekers and verified employers across Bangladesh — local hiring, structured listings, and the mobile app for applications.",
  openGraph: {
    title: "Ummah Jobs",
    description:
      "Purpose-led hiring for Bangladesh. Verified employers, districts and upazilas, and a mobile-first experience.",
    siteName: "Ummah Jobs",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}
