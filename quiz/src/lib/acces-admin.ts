/**
 * Accès à l'administration : un code d'accès choisi par l'animateur, stocké
 * uniquement sous forme de condensat SHA-256 salé dans ce navigateur.
 * C'est une protection contre les curieux sur un appareil partagé, pas une
 * barrière de sécurité serveur : l'application ne contient aucun secret.
 */
const CLE_CODE = "cda-quiz.admin.code";
const CLE_SESSION = "cda-quiz.admin.session";

function enHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function condensat(sel: string, code: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error("L'administration demande une connexion sécurisée (https ou localhost).");
  }
  const donnees = new TextEncoder().encode(`${sel}:${code}`);
  return enHex(await crypto.subtle.digest("SHA-256", donnees));
}

export function codeDejaDefini(): boolean {
  return localStorage.getItem(CLE_CODE) !== null;
}

export async function definirCode(code: string): Promise<void> {
  const sel = enHex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const hash = await condensat(sel, code);
  localStorage.setItem(CLE_CODE, JSON.stringify({ sel, hash }));
  sessionStorage.setItem(CLE_SESSION, "1");
}

export async function verifierCode(code: string): Promise<boolean> {
  const brut = localStorage.getItem(CLE_CODE);
  if (!brut) return false;
  const { sel, hash } = JSON.parse(brut) as { sel: string; hash: string };
  const ok = (await condensat(sel, code)) === hash;
  if (ok) sessionStorage.setItem(CLE_SESSION, "1");
  return ok;
}

export function adminConnecte(): boolean {
  return sessionStorage.getItem(CLE_SESSION) === "1";
}

export function deconnecterAdmin() {
  sessionStorage.removeItem(CLE_SESSION);
}

/** Efface le code : l'administration redemandera un code à créer. Les quiz ne sont pas supprimés. */
export function effacerCodeAdmin() {
  localStorage.removeItem(CLE_CODE);
  sessionStorage.removeItem(CLE_SESSION);
}
