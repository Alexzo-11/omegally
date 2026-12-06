// app/layout.jsx
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';

export const metadata = {
  metadataBase: new URL('https://omegally.store'),
  title: {
    default: 'Omegally — Shop Smart, Pay Small Small',
    template: '%s | Omegally',
  },
  description: 'Omegally is Nigeria\'s premier online store for premium electronics, fashion, and gadgets. Shop now and Pay Small Small with our flexible installment plans.',
  keywords: ['Omegally', 'omegally maiduguri', 'online shopping Nigeria', 'installment payment Nigeria', 'buy gadgets Maiduguri', 'fashion store Nigeria', 'omegally store'],
  authors: [{ name: 'Omegally' }],
  creator: 'Omegally',
  publisher: 'Omegally',
  
  // Open Graph (for WhatsApp, Facebook, Instagram previews)
  openGraph: {
    title: 'Omegally — Shop Smart, Pay Small Small',
    description: 'Shop premium products with flexible installment payments.',
    url: 'https://omegally.store',
    siteName: 'Omegally',
    images: [
      {
        url: 'https://omegally.store/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Omegally - Shop Smart',
      },
    ],
    locale: 'en_NG',
    type: 'website',
  },

  // Twitter / X
  twitter: {
    card: 'summary_large_image',
    title: 'Omegally — Shop Smart, Pay Small Small',
    description: 'Shop premium products with flexible installment payments.',
    images: ['https://omegally.store/og-image.jpg'],
  },

  // Robots (tells Google to index the site)
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // Google Search Console Verification
  verification: {
    google: "7Um0EVHw5vttqZsf-jbkXMtWmurh-cRWL1I58fo2BzM",
  },
};

export default function RootLayout({ children }) {
  // WebSite Schema (helps Google understand your site structure)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Omegally',
    url: 'https://omegally.store',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://omegally.store/products?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" />
        
        {/* Favicon */}
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        {/* WebSite Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        
        <AuthProvider>
          <ThemeProvider>
            <CartProvider>{children}</CartProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}