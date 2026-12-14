import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Orderwise',
  description: 'AI-powered omnichannel sales and inventory assistant for small retail shops.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

