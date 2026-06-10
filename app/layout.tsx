import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import { Toaster } from 'react-hot-toast';

const geist = Geist({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Agro-pastorale Tech — Générateur de textes',
  description: 'Générer des textes Facebook pour Agro-pastorale Tech',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className={`${geist.className} bg-gray-50 min-h-screen`}>
        {children}
        <Toaster position="top-right" toastOptions={{ style: { borderRadius: '10px', fontSize: '14px' } }} />
      </body>
    </html>
  );
}
