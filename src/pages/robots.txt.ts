import type { APIRoute } from 'astro';
import { withBase } from '../data/content';

export const GET: APIRoute = ({ site, url }) => {
  const sitemap = new URL(withBase('/sitemap.xml'), site || url);
  return new Response('User-agent: *\nAllow: /\nSitemap: ' + sitemap.href + '\n');
};
