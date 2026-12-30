import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';

const archivo = Archivo({ subsets: ['latin', 'latin-ext'], axes: ['wdth'] });

const title = 'Deck: work clothes that feel like a day off';
const description = 'Shirts, trousers and jackets for women, men and kids. Free delivery on every order.';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_STORE_URL || 'http://localhost:3000'),
  title: { default: title, template: '%s | Deck' },
  description,
  openGraph: { type: 'website', locale: 'en_IN', siteName: 'Deck', title, description },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className={archivo.className}>
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
