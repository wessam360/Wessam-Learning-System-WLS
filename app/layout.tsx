import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Wessam Learning System (WLS) | High-Performance Academy LMS',
  description:
    'Wessam Learning System (WLS) is a high-performance Learning Management System designed to scale for 500+ active students. Developed by Wessam Aftab.',
  icons: {
    icon: '/images.png',
    shortcut: '/images.png',
    apple: '/images.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/images.png" type="image/png" sizes="any" />
        <link rel="shortcut icon" href="/images.png" type="image/png" />
        <link rel="apple-touch-icon" href="/images.png" />
      </head>
      <body suppressHydrationWarning className={`${inter.className} min-h-screen flex flex-col antialiased bg-[var(--background)] text-[var(--foreground)]`}>
        <ThemeProvider>
          <Navbar />
          <main className="flex-1 w-full flex flex-col">
            {children}
          </main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
