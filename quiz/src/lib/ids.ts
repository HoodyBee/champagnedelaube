/** Identifiant court et unique, sans caractères ambigus. */
export function nouvelId(prefixe = ""): string {
  const alea = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 12)
    : Math.random().toString(36).slice(2, 14);
  return prefixe + alea;
}
