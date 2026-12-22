\set ON_ERROR_STOP 1
\set QUIET 1
\set jeton 'jeton-hote-de-test-123456'
\set quiz `cat supabase/tests/fixtures/quiz.json`
\set etapes `cat supabase/tests/fixtures/etapes.json`

-- Outils de test (créés par le propriétaire de la base, appelables par anon)
CREATE OR REPLACE FUNCTION public.t_attendre(p_sql text, p_erreur text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE p_sql;
  RETURN 'FAIL: aucune erreur (attendu ' || p_erreur || ')';
EXCEPTION WHEN OTHERS THEN
  IF SQLERRM = p_erreur THEN RETURN 'OK';
  ELSE RETURN 'FAIL: ' || SQLERRM || ' (attendu ' || p_erreur || ')';
  END IF;
END $$;
CREATE OR REPLACE FUNCTION public.t_avancer_tout(p_code text, p_jeton text) RETURNS integer LANGUAGE plpgsql AS $$
DECLARE n integer := 0;
BEGIN
  LOOP
    BEGIN
      PERFORM public.qz_hote_avancer(p_code, p_jeton);
      n := n + 1;
    EXCEPTION WHEN OTHERS THEN
      IF SQLERRM IN ('derniere_etape', 'partie_terminee') THEN RETURN n; END IF;
      RAISE;
    END;
  END LOOP;
END $$;
GRANT EXECUTE ON FUNCTION public.t_attendre(text, text), public.t_avancer_tout(text, text) TO anon;

SET ROLE anon;
\echo === 1. Création de la partie (anon)
SELECT code, session_id FROM qz_creer_session('Partie de test', :'quiz'::jsonb, :'etapes'::jsonb, :'jeton') \gset
\echo code=:code
SELECT t_attendre(format('select qz_creer_session(%L,%L::jsonb,%L::jsonb,%L)', 'x', '{}', '[]', 'court'), 'jeton_trop_court') AS "jeton court";
SELECT t_attendre(format('select qz_creer_session(%L,%L::jsonb,%L::jsonb,%L)', 'x', '{"manches":[]}', '[{}]', 'jeton-suffisant-123456'), 'quiz_invalide') AS "quiz invalide";

\echo === 2. Participants
SELECT qz_rejoindre(:'code', 'Anaïs')->>'participant' AS p1 \gset
SELECT qz_rejoindre(:'code', 'Basile')->>'participant' AS p2 \gset
SELECT t_attendre(format('select qz_rejoindre(%L,%L)', :'code', 'ANAÏS'), 'pseudo_pris') AS "pseudo déjà pris (casse ignorée)";
SELECT t_attendre(format('select qz_rejoindre(%L,%L)', :'code', 'A'), 'pseudo_invalide') AS "pseudo trop court";
SELECT t_attendre(format('select qz_rejoindre(%L,%L)', 'ZZZZZZ', 'Chloé'), 'session_introuvable') AS "code inconnu";

\echo === 3. Lobby puis progression jusqu a la question 1 (etape 2)
SELECT t_avancer_tout_n FROM (SELECT 0 AS t_avancer_tout_n) x \gset
SELECT qz_hote_avancer(:'code', :'jeton') IS NOT NULL AS avance_1;
SELECT qz_hote_avancer(:'code', :'jeton') IS NOT NULL AS avance_2;
SELECT qz_hote_avancer(:'code', :'jeton') IS NOT NULL AS avance_3;
SELECT etape_index, etape_genre, etape_manche, etape_question, statut FROM qz_sessions WHERE code = :'code';
SELECT 'fuite bonneReponse dans payload (attendu false)' AS controle, (payload ? 'bonneReponse') AS valeur FROM qz_sessions WHERE code = :'code';
SELECT 'payload question (4 réponses, chrono)' AS controle, jsonb_array_length(payload->'reponses') AS nb, payload->>'chrono' AS chrono FROM qz_sessions WHERE code = :'code';
SELECT t_attendre(format('select qz_hote_avancer(%L,%L)', :'code', 'mauvais-jeton-xxxxxxxx'), 'acces_refuse') AS "hôte : mauvais jeton";
SELECT t_attendre('select count(*) from qz_secrets', 'permission denied for table qz_secrets') AS "lecture directe des bonnes réponses";
SELECT t_attendre('select count(*) from qz_reponses', 'permission denied for table qz_reponses') AS "lecture directe des réponses";
SELECT t_attendre('select qz_placer_etape(gen_random_uuid(), 0)', 'permission denied for function qz_placer_etape') AS "fonction interne non appelable";

\echo === 4. Réponses pendant la question
SELECT qz_repondre(:'code', :'p1'::uuid, 2) AS reponse_anaïs;
SELECT qz_repondre(:'code', :'p2'::uuid, 0) AS reponse_basile;
SELECT t_attendre(format('select qz_repondre(%L,%L,1)', :'code', :'p1'), 'deja_repondu') AS "double réponse refusée";
SELECT t_attendre(format('select qz_repondre(%L,%L,1)', :'code', gen_random_uuid()), 'participant_inconnu') AS "participant inconnu";
SELECT t_attendre(format('select qz_repondre(%L,%L,9)', :'code', :'p2'), 'choix_invalide') AS "choix hors 0-3";
SELECT 'état pendant la question : pas de bonne réponse ni de points' AS controle,
       (qz_etat(:'code', :'p1'::uuid)->'moi'->>'bonne') AS bonne, (qz_etat(:'code', :'p1'::uuid)->'moi'->>'points') AS points;
SELECT qz_hote_resultats(:'code', :'jeton') AS resultats_hote;

\echo === 5. Passage à la correction : calcul des points côté serveur
SELECT qz_hote_avancer(:'code', :'jeton') IS NOT NULL AS vers_correction;
SELECT 'correction : bonne réponse visible' AS controle, (payload->>'bonneReponse') AS bonne_reponse FROM qz_sessions WHERE code = :'code';
SELECT 'p1 (juste, immédiat) : points' AS controle, (qz_etat(:'code', :'p1'::uuid)->'moi'->>'points')::int AS points, (qz_etat(:'code', :'p1'::uuid)->'moi'->>'bonne') AS bonne;
SELECT 'p2 (faux) : points' AS controle, (qz_etat(:'code', :'p2'::uuid)->'moi'->>'points')::int AS points, (qz_etat(:'code', :'p2'::uuid)->'moi'->>'bonne') AS bonne;
SELECT 'classement (rang 1 pour Anaïs)' AS controle, qz_etat(:'code', :'p2'::uuid)->'moi'->>'rang' AS rang_basile, qz_etat(:'code', :'p1'::uuid)->'moi'->>'rang' AS rang_anais;

\echo === 6. Retour arrière : la question est rouverte, les points annulés
SELECT qz_hote_retour(:'code', :'jeton') IS NOT NULL AS retour_ok;
SELECT 'après retour : étape' AS controle, etape_genre, etape_index FROM qz_sessions WHERE code = :'code';
SELECT 'après retour : total p1 (attendu 0)' AS controle, (qz_etat(:'code', :'p1'::uuid)->'moi'->>'total')::int AS total;
RESET ROLE;
SELECT 'après retour : réponses supprimées (attendu 0)' AS controle, count(*) FROM qz_reponses WHERE session_id = (SELECT id FROM qz_sessions WHERE code = :'code');
SET ROLE anon;
SELECT qz_repondre(:'code', :'p1'::uuid, 2) AS p1_repond_a_nouveau;
RESET ROLE;
UPDATE qz_sessions SET etape_debut = now() - interval '2 minutes' WHERE code = :'code';
SET ROLE anon;
SELECT t_attendre(format('select qz_repondre(%L,%L,0)', :'code', :'p2'), 'temps_ecoule') AS "réponse après le délai refusée";
RESET ROLE;
UPDATE qz_sessions SET etape_debut = now() WHERE code = :'code';
SET ROLE anon;
SELECT qz_hote_avancer(:'code', :'jeton') IS NOT NULL AS revient_correction;
SELECT 'total p1 après nouvelle validation (≈1000)' AS controle, (qz_etat(:'code', :'p1'::uuid)->'moi'->>'total')::int AS total;

\echo === 7. Fin de partie
SELECT t_avancer_tout(:'code', :'jeton') AS etapes_restantes_franchies;
SELECT 'statut final (attendu termine, étape 29)' AS controle, statut, etape_index FROM qz_sessions WHERE code = :'code';
SELECT t_attendre(format('select qz_rejoindre(%L,%L)', :'code', 'Chloé'), 'partie_terminee') AS "rejoindre une partie terminée";
SELECT 'classement final' AS controle, qz_etat(:'code')->'classement' AS classement;
RESET ROLE;
SELECT 'nettoyage par l administrateur (retour attendu 0 : rien de vieux)' AS controle, qz_nettoyer() AS supprimees;
