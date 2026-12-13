import type { Metadata } from 'next';
import { Fraunces, Outfit } from 'next/font/google';
import React from 'react';
import { AppProviders } from '@/core/providers';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Trizazu — Travel Management Platform',
  description: 'Multi-tenant Travel Operations & Agency Management',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${outfit.variable} ${fraunces.variable}`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
