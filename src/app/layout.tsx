import type { Metadata } from 'next';
import { Geist, Inter } from 'next/font/google';
import React from 'react';
import { AppProviders } from '@/core/providers';
import './globals.css';

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Trizazu — Travel Operator',
  description: 'Multi-tenant Travel Operations & Agency Management',
  icons: {
    icon: '/brand/favicon.svg',
  },
};

const themeScript = `try{var t=localStorage.getItem('trizazu_theme')||localStorage.getItem('trizazu-theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');document.documentElement.dataset.theme=t;if(t==='dark')document.documentElement.classList.add('dark')}catch(e){document.documentElement.dataset.theme='light'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${geist.variable} ${inter.variable}`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
