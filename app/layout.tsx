import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'NUVITA | Premium Biscuits',
  description: 'Invest in Nuvita premium biscuits and earn daily returns.',
  applicationName: 'NUVITA',
  keywords: ['Nuvita', 'biscuits', 'cookies', 'wafers', 'invest', 'daily returns', 'Uganda'],
  authors: [{ name: 'NUVITA' }],
  icons: {
    icon: '/nuvita-logo.png',
    shortcut: '/nuvita-logo.png',
    apple: '/nuvita-logo.png',
  },
  openGraph: {
    title: 'NUVITA | Premium Biscuits',
    description: 'Invest in Nuvita premium biscuits and earn daily returns.',
    siteName: 'NUVITA',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#0a0705',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}