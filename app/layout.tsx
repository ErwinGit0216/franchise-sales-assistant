import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Franchise Sales Assistant',
  description: 'Ask sales questions about the Famous Belgian Waffle store and get a Monday order suggestion.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
