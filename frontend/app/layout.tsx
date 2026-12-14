import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Visit Flow',
  description: 'Prototype pencatatan & pemantauan rencana kunjungan tim lapangan',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
