import type { Metadata } from "next";
import { DM_Sans, Newsreader } from "next/font/google";
import "./globals.css";
import { Toaster } from 'sonner';

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FoodBridge | Surplus Food Redistribution",
  description: "Turning Surplus into Sustenance. The intelligent platform connecting surplus food providers with verified NGOs.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster 
          position="top-right" 
          toastOptions={{
            style: {
              background: 'var(--surface)',
              border: '1px solid var(--hairline)',
              color: 'var(--ink)',
            },
            classNames: {
              toast: 'rounded-md shadow-none font-sans',
              success: 'bg-sage border-hairline text-brand',
              error: 'bg-danger-surface border-hairline text-danger',
              warning: 'bg-warning-surface border-hairline text-ochre-text',
              info: 'bg-subtle border-hairline text-body',
            }
          }}
        />
      </body>
    </html>
  );
}
