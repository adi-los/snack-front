import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Snack Kitchen — Fresh Flavors, Every Day',
  description:
    'Discover our delicious menu crafted with the finest ingredients. Order online or visit us today.',
  openGraph: {
    title: 'Snack Kitchen',
    description: 'Fresh flavors, every day.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🍽️</text></svg>" />
      </head>
      <body>{children}</body>
    </html>
  );
}
