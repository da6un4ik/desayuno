import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Desayuno',
  description: 'Твой завтрак за 10 секунд'
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
