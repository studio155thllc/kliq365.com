import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'KLIQ365',
  description: 'KLIQ365 – Unified social, messaging, and creator platform.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

