import type { Metadata } from "next";
import { UnifrakturMaguntia, Cinzel, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const gothicFont = UnifrakturMaguntia({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-gothic",
  display: "swap",
});

const luxuryFont = Cinzel({
  weight: ["600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-luxury",
  display: "swap",
});

const sansFont = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "JS NAILS — Cotizador Digital & Agenda Oficial",
  description:
    "Cotizador digital interactivo, menú de autor gótico y agenda oficial en tiempo real para JS Nails.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${gothicFont.variable} ${luxuryFont.variable} ${sansFont.variable} scroll-smooth`}
    >
      <body className="min-h-screen bg-goth-950 font-sans text-slate-200 antialiased selection:bg-lilac-600/35 selection:text-white">
        {children}
      </body>
    </html>
  );
}
