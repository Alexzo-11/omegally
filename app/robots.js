// app/robots.js
export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/admin/*',
          '/dashboard',
          '/profile',
          '/cart',
          '/payment',
          '/payment/*',
          '/api/*',
        ],
      },
    ],
    sitemap: 'https://omegally.store/sitemap.xml',
  };
}