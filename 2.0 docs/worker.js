// =========================================================================
// ACE · Worker de la página
// Sirve los archivos de "2.0 docs" y reenvía /api/* a la API (VM), por el mismo dominio de la página.
// Así la sesión de Cloudflare Access (la misma de /admin) llega a la API sin cruzar dominios:
// Access agrega el encabezado Cf-Access-Jwt-Assertion y la API verifica su firma.
// =========================================================================
const API_ORIGIN = 'https://api.ai-climate-risk-portfolio-explorer.org';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      // /api/cvar/me/runs → https://api…/v1/cvar/me/runs
      const destino = new URL(API_ORIGIN + '/v1' + url.pathname.slice(4) + url.search);
      const h = new Headers(request.headers);
      h.delete('cookie');                       // la cookie de la página no viaja a la API
      h.delete('host');
      const ip = request.headers.get('cf-connecting-ip');
      if (ip) h.set('x-forwarded-for', ip);
      const resp = await fetch(destino, {
        method: request.method,
        headers: h,
        body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
        redirect: 'manual'
      });
      const out = new Response(resp.body, resp);
      out.headers.set('cache-control', 'no-store');
      return out;
    }
    return env.ASSETS.fetch(request);
  }
};
