import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';
import './cellar.css';
import CellarSession from '@/components/CellarSession';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Flint Cellar',
  description: 'Manage your wine collection with ease - track inventory, mark wines as consumed, and add tasting notes.',
  keywords: 'wine, cellar, inventory, management, collection',
  applicationName: 'Flint Cellar',
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: 'Flint', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#851c38',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen">
          <CellarSession>{children}</CellarSession>
        </div>
        <Analytics />
      </body>
    </html>
  );
}
