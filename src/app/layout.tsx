import type { Metadata } from 'next';
import { Poppins, Montserrat } from 'next/font/google';
import './globals.css';
import Link from 'next/link';
import NavigationShell from './NavigationShell';

const poppins = Poppins({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-poppins',
  weight: ['300', '400', '500', '600', '700'],
});

const montserrat = Montserrat({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-montserrat',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Conie Bakes Admin',
  description: 'Conie Bakes Bakery Administrator Portal',
  icons: {
    icon: '/favicon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // <html lang="en" className={`dark ${poppins.variable} ${montserrat.variable}`}>
   <html lang="en" className={` ${poppins.variable} ${montserrat.variable}`}>
      <body>
        <NavigationShell>
          {children}
        </NavigationShell>
      </body>
    </html>
  );
}
