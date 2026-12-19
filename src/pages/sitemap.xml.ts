import type { APIRoute } from 'astro';
import { locales, withBase } from '../data/content';

export const GET: APIRoute = ({ site, url }) => {
  const entries = locales.map((lang) => {
    const location = new URL(withBase('/' + lang + '/'), site || url);
    return '<url><loc>' + location.href + '</loc></url>';
  });
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      entries.join('') +
      '</urlset>',
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
