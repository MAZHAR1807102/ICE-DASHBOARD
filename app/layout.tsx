import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Saira } from "next/font/google";
import "./globals.css";
import Providers from "./components/Providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Display face for headings and big numbers: squared, technical.
const saira = Saira({
  variable: "--font-saira",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Same name the page shows: "CSE Portal". Inner pages set a short title and get " · CSE Portal".
  title: {
    default: "CSE Portal · Department of CSE, Imperial College of Engineering",
    template: "%s · CSE Portal",
  },
  description: "Your results, CT marks, attendance and dues, straight from the Department of CSE, Imperial College of Engineering — no visit to the office.",
  applicationName: "CSE Portal",
};

export const viewport: Viewport = { themeColor: "#213f46" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${saira.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
