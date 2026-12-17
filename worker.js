// =============================================================
// worker.js — entry point for Cloudflare Workers.
//   /api/...      → the server code in api.js (uses the D1 database)
//   everything else → the static site (index.html, style.css, ...)
// Run locally: npx wrangler dev      Deploy: npx wrangler deploy
// =============================================================

import { handleApi } from "./api.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const route = url.pathname.slice("/api/".length).replace(/\/+$/, "");
      return handleApi(request, env, route);
    }
    return env.ASSETS.fetch(request);
  },
};
