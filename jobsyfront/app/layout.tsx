import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Geist, Geist_Mono, Tektur } from "next/font/google";
import "./globals.css";
import 'flowbite';
import { PrimeReactProvider } from "primereact/api";
import { NotificationsSysteme } from "@/components/systeme/NotificationsSysteme";
import { BandeauAttenteApi } from "@/components/systeme/BandeauAttenteApi";

// Geist et Geist Mono ne servent plus qu'aux anciens écrans : sans préchargement, elles ne se téléchargent que là où une page les utilise
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

// Polices du Système (refonte gamifiée) : titres et chiffres de rang, puis texte courant très lisible
const tektur = Tektur({
  variable: "--font-tektur",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  // Next.js n'a pas les métriques de cette police pour ajuster la police de secours : on garde la pile de --font-lisible
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Jobsy",
  description: "",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${tektur.variable} ${atkinson.variable} antialiased`} suppressHydrationWarning
      >
        <PrimeReactProvider>
          {/* Seul rendu des notifications du site : un second Toaster les afficherait deux fois */}
          <NotificationsSysteme />
          <BandeauAttenteApi />
          {children}
        </PrimeReactProvider>
      </body>
    </html>
  );
}
