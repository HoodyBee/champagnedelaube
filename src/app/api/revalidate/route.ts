import { revalidateTag } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { parseBody } from "next-sanity/webhook";

// Appelé par Sanity (webhook) à chaque publication : vide le cache des pages
// concernées pour que le site soit à jour en quelques secondes.
// Le secret partagé (SANITY_REVALIDATE_SECRET) empêche quiconque d'autre de l'appeler.
export async function POST(req: NextRequest) {
  const refus = () => NextResponse.json({ message: "Non autorisé" }, { status: 401 });
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    // Réglage manquant côté Netlify : on le signale dans les journaux, mais on répond 401 (pas 500).
    console.error("SANITY_REVALIDATE_SECRET manquant");
    return refus();
  }
  // Pas de signature Sanity : appel d'un robot ou d'un inconnu.
  if (!req.headers.get("sanity-webhook-signature")) return refus();

  let body: { _type?: string } | null;
  try {
    const resultat = await parseBody<{ _type?: string }>(req, secret);
    if (!resultat.isValidSignature) return refus();
    body = resultat.body;
  } catch {
    // Signature ou contenu illisible : refusé, sans erreur 500.
    return refus();
  }
  if (!body?._type) {
    return NextResponse.json({ message: "Type de document manquant" }, { status: 400 });
  }
  try {
    // Vide le cache de ce type de document, et celui des données partagées
    // (réglages, menus…) pour garder le site cohérent.
    revalidateTag(body._type, "max");
    revalidateTag("sanity", "max");
    return NextResponse.json({ revalidated: [body._type, "sanity"] });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ message: "Erreur" }, { status: 500 });
  }
}
