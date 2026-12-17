import type { Metadata } from 'next';
import { Inter, Fraunces } from 'next/font/google';
import './globals.css';

const sans = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-sans' });
const serif = Fraunces({ subsets: ['latin', 'latin-ext'], variable: '--font-serif' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || 'http://localhost:3000'),
  title: 'proje360 — Konut projeleri için interaktif satış platformu',
  description: 'İnşaat ve emlak firmaları için interaktif proje sitesi, daire seçici, yapay zekâ satış asistanı, CRM ve hazır video çıktıları.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
