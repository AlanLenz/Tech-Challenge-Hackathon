import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Atkinson_Hyperlegible_Next, Lexend, Nunito } from 'next/font/google';
import './globals.css';

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-nunito',
  display: 'swap',
});

const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-atkinson',
  display: 'swap',
  adjustFontFallback: false,
});

const lexend = Lexend({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-lexend',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Autonominhos · Área dos Pais',
  description:
    'Crescer fazendo. Rotina, escola e autonomia das crianças num só lugar, com motivação no lugar de cobrança.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${nunito.variable} ${atkinson.variable} ${lexend.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
