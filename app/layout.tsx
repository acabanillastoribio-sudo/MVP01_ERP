import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'EUDR Generator | Extech Solutions',
  description: 'Generador de Declaraciones de Diligencia Debida EUDR (Reglamento UE 2023/1115)',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
