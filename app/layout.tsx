import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  applicationName: 'PRJCT180',
  title: 'PRJCT180',
  description: 'Tu entrenamiento a medida.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/logo.jpg', apple: '/logo.jpg' },
  appleWebApp: { capable: true, title: 'PRJCT180', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0f172a',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
