import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { redirections } from "./src/redirections";

// ---------------------------------------------------------------------------
// En-têtes de sécurité, sur tout le site.
// Strict-Transport-Security et X-Content-Type-Options sont déjà ajoutés par Netlify : on ne les
// répète pas (un en-tête en double peut être ignoré par le navigateur).
// ---------------------------------------------------------------------------
const SANITY_PROJET = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "amwjqoim";
const DEV = process.env.NODE_ENV === "development";

// Règles appliquées pour de bon : elles ne peuvent rien casser sur ce site.
//  - frame-ancestors 'self' : le site ne peut pas être affiché dans une page d'un autre site ;
//  - base-uri 'self' / object-src 'none' : ferment deux portes d'attaque classiques.
const CSP_STRICTE = ["frame-ancestors 'self'", "base-uri 'self'", "object-src 'none'"].join("; ");

// Politique complète, en mode « observation » (Report-Only) : le navigateur signale dans sa
// console ce qui serait bloqué, mais ne bloque rien. À passer en mode strict après quelques
// semaines sans alerte. Le Studio (/studio) n'est pas concerné (il charge beaucoup de services Sanity).
const CSP_OBSERVATION = [
  "default-src 'self'",
  // 'unsafe-inline' : Next.js et le site insèrent de petits scripts dans la page (données Google, bandeau d'âge).
  `script-src 'self' 'unsafe-inline'${DEV ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com https://plausible.io`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://cdn.sanity.io",
  "media-src 'self' blob: https://cdn.sanity.io",
  "font-src 'self' data:",
  `connect-src 'self' https://${SANITY_PROJET}.api.sanity.io https://${SANITY_PROJET}.apicdn.sanity.io https://challenges.cloudflare.com https://plausible.io`,
  "frame-src 'self' https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const EN_TETES_SECURITE = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Caméra, micro, géolocalisation… désactivés : le site n'en a pas besoin.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=(), browsing-topics=()" },
  { key: "Content-Security-Policy", value: CSP_STRICTE },
];

const nextConfig: NextConfig = {
  // Ne pas annoncer « X-Powered-By: Next.js » aux robots.
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: EN_TETES_SECURITE },
      // Toutes les adresses sauf le Studio : politique complète en observation.
      { source: "/((?!studio).*)", headers: [{ key: "Content-Security-Policy-Report-Only", value: CSP_OBSERVATION }] },
    ];
  },
  // Indexation décidée à la construction : Netlify fournit CONTEXT=production pendant la
  // construction du site en ligne, mais pas aux pages calculées à la visite. La valeur est
  // donc figée ici (voir SITE_INDEXABLE dans src/i18n/metadata.ts).
  env: { SITE_INDEXABLE_BUILD: process.env.CONTEXT === "production" || process.env.SITE_INDEXABLE === "1" ? "1" : "0" },
  cacheComponents: true,
  partialPrefetching: true,
  // Page 404 pour les adresses qui ne correspondent à aucune page (src/app/global-not-found.tsx).
  experimental: { globalNotFound: true },
  // Les URL de l'ancien site WordPress se terminent par « / » : on garde ce format
  // pour préserver le référencement (/vignerons/ et non /vignerons).
  trailingSlash: true,
  // Anciennes adresses WordPress qui disparaissent : redirections 301 (voir src/redirections.ts).
  async redirects() {
    return redirections;
  },
  images: {
    // Images hébergées par Sanity.
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
    // Qualités autorisées (obligatoire depuis Next.js 16 : une valeur hors liste est ramenée à 75).
    // 80 : réglage courant ; 85 : grandes photos (fond de l'accueil, pages terroirs, Dégustations privées).
    qualities: [75, 80, 85],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Le plugin next-intl relie src/i18n/request.ts (chargement des traductions).
const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
