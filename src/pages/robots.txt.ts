import type { APIRoute } from "astro";

// Generated so the sitemap URL follows the build's domain (astro.config.mjs `site`).
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL("sitemap-index.xml", site)}\n`);
