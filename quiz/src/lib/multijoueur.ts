import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";
import type { Etape } from "./flow";
import type { Quiz } from "../types/quiz";

/**
 * Couche multijoueur : toutes les actions passent par des fonctions SQL (RPC).
 * La clé « anon » est publique par conception : la sécurité repose sur les politiques RLS
 * et sur les fonctions de supabase/schema.sql, pas sur le secret de cette clé.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const cleAnon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const multijoueurDisponible = Boolean(url && cleAnon);

let client: SupabaseClient | null = null;
function supa(): SupabaseClient {
  if (!url || !cleAnon) {
    throw new Error("Le mode multijoueur n'est pas configuré : renseignez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY (voir docs/SUPABASE.md).");
  }
  client ??= createClient(url, cleAnon, { auth: { persistSession: false } });
  return client;
}

const MESSAGES: Record<string, string> = {
  session_introuvable: "Cette partie n'existe pas. Vérifiez le code affiché sur l'écran principal.",
  partie_terminee: "Cette partie est terminée.",
  partie_complete: "La partie est complète.",
  pseudo_pris: "Ce pseudonyme est déjà utilisé dans cette partie. Choisissez-en un autre.",
  pseudo_invalide: "Le pseudonyme doit comporter entre 2 et 20 caractères.",
  deja_repondu: "Votre réponse est déjà enregistrée pour cette question.",
  temps_ecoule: "Le temps est écoulé pour cette question.",
  pas_de_question_en_cours: "Aucune question n'est ouverte pour le moment.",
  participant_inconnu: "Participant inconnu. Rejoignez de nouveau la partie.",
  choix_invalide: "Réponse invalide.",
  acces_refuse: "Jeton d'animateur invalide. Ouvrez la partie depuis l'appareil qui l'a créée.",
  jeton_trop_court: "Le jeton de la partie est trop court.",
  quiz_invalide: "Le quiz envoyé n'est pas valide.",
  debut_atteint: "Vous êtes déjà au début de la partie.",
  derniere_etape: "La partie est arrivée à son terme.",
};

async function rpc<T>(nom: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supa().rpc(nom, args);
  if (error) {
    const cle = Object.keys(MESSAGES).find((k) => error.message.includes(k));
    throw new Error(cle ? MESSAGES[cle] : "Connexion impossible. Vérifiez internet et réessayez.");
  }
  return data as T;
}

/* ---------- Types renvoyés par le serveur ---------- */

export interface EtatSession {
  session: {
    id: string;
    code: string;
    titre: string;
    statut: "attente" | "en_cours" | "termine";
    etapeIndex: number;
    nbEtapes: number;
    genre: Etape["genre"] | null;
    manche: number | null;
    question: number | null;
    payload: Record<string, unknown>;
    debut: string | null;
    chrono: number | null;
  };
  serveur: string;
  participants: number;
  joueurs: { id: string; pseudo: string }[];
  classement: { id: string; pseudo: string; total: number }[];
  moi: { id: string; pseudo: string; total: number; rang: number; choix: number | null; bonne: boolean; points: number } | null;
}

export interface ResultatsHote {
  repondus: number;
  total: number;
  repartition: number[];
}

/* ---------- Actions ---------- */

export async function creerPartieEnLigne(titre: string, quiz: Quiz, etapes: Etape[], jeton: string) {
  const lignes = await rpc<{ code: string; session_id: string }[]>("qz_creer_session", {
    p_titre: titre,
    p_quiz: quiz,
    p_etapes: etapes,
    p_hote_jeton: jeton,
  });
  return { code: lignes[0].code, sessionId: lignes[0].session_id };
}

export function rejoindrePartie(code: string, pseudo: string) {
  return rpc<{ participant: string; pseudo: string }>("qz_rejoindre", { p_code: code, p_pseudo: pseudo });
}

export function etatSession(code: string, participantId?: string) {
  return rpc<EtatSession>("qz_etat", { p_code: code, p_participant: participantId ?? null });
}

export function repondre(code: string, participantId: string, choix: number) {
  return rpc<{ ok: boolean }>("qz_repondre", { p_code: code, p_participant: participantId, p_choix: choix });
}

export function hoteAvancer(code: string, jeton: string) {
  return rpc("qz_hote_avancer", { p_code: code, p_jeton: jeton });
}
export function hoteRetour(code: string, jeton: string) {
  return rpc("qz_hote_retour", { p_code: code, p_jeton: jeton });
}
export function hoteResultats(code: string, jeton: string) {
  return rpc<ResultatsHote>("qz_hote_resultats", { p_code: code, p_jeton: jeton });
}
export function hoteTerminer(code: string, jeton: string) {
  return rpc("qz_hote_terminer", { p_code: code, p_jeton: jeton });
}

/** Écoute les changements de la partie ; renvoie la fonction d'arrêt. Le sondage du hook reste le filet de sécurité. */
export function ecouterSession(sessionId: string, surChangement: () => void): () => void {
  if (!url || !cleAnon) return () => {};
  const canal: RealtimeChannel = supa()
    .channel(`qz-${sessionId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "qz_sessions", filter: `id=eq.${sessionId}` }, surChangement)
    .on("postgres_changes", { event: "*", schema: "public", table: "qz_participants", filter: `session_id=eq.${sessionId}` }, surChangement)
    .subscribe();
  return () => {
    void supa().removeChannel(canal);
  };
}

/* ---------- Jetons et mémoire de l'appareil (aucune donnée personnelle) ---------- */

/** Jeton secret de l'hôte : il reste sur cet appareil, seul son condensat est en base. */
export function genererJeton(): string {
  const octets = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...octets)).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" })[c] ?? "");
}

export const memoriserJeton = (code: string, jeton: string) => localStorage.setItem(`cda-quiz.hote.${code}`, jeton);
export const lireJeton = (code: string) => localStorage.getItem(`cda-quiz.hote.${code}`) ?? "";

export function memoriserJoueur(code: string, joueur: { id: string; pseudo: string }) {
  localStorage.setItem(`cda-quiz.joueur.${code}`, JSON.stringify(joueur));
}
export function lireJoueur(code: string): { id: string; pseudo: string } | null {
  try {
    return JSON.parse(localStorage.getItem(`cda-quiz.joueur.${code}`) ?? "null");
  } catch {
    return null;
  }
}
export const oublierJoueur = (code: string) => localStorage.removeItem(`cda-quiz.joueur.${code}`);
