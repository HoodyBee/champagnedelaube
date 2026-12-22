-- =============================================================================
-- Champagne de l'Aube – Le Quiz des Terroirs : mode multijoueur (Supabase)
--
-- À exécuter UNE FOIS dans le SQL Editor de votre projet Supabase (voir docs/SUPABASE.md).
-- Relançable sans risque : les tables et fonctions sont recréées proprement.
--
-- Principes de sécurité :
--  * Les participants ne lisent jamais la bonne réponse : elle est dans qz_secrets,
--    table sans aucune politique d'accès pour anon / authenticated.
--  * Toutes les écritures passent par des fonctions (RPC) qui contrôlent l'état de la partie
--    et le délai de réponse côté serveur (heure de la base, pas celle du téléphone).
--  * Une seule réponse par participant et par question (clé primaire).
--  * L'hôte est authentifié par un jeton secret : seul son condensat SHA-256 est stocké.
-- =============================================================================

-- ---------- Nettoyage (relançable) ----------
drop table if exists public.qz_scores cascade;
drop table if exists public.qz_reponses cascade;
drop table if exists public.qz_participants cascade;
drop table if exists public.qz_secrets cascade;
drop table if exists public.qz_sessions cascade;

-- ---------- Tables ----------
create table public.qz_sessions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  titre text not null check (char_length(titre) between 1 and 120),
  statut text not null default 'attente' check (statut in ('attente', 'en_cours', 'termine')),
  nb_etapes integer not null check (nb_etapes > 0),
  etape_index integer not null default -1,
  etape_genre text,
  etape_manche integer,
  etape_question integer,
  -- Contenu public de l'étape en cours (jamais la bonne réponse, sauf à la correction).
  payload jsonb not null default '{}'::jsonb,
  etape_debut timestamptz,
  chrono integer,
  cree_le timestamptz not null default now()
);

-- Contenu complet du quiz (avec les bonnes réponses) : lisible par les fonctions seulement.
create table public.qz_secrets (
  session_id uuid primary key references public.qz_sessions(id) on delete cascade,
  quiz jsonb not null,
  etapes jsonb not null,
  jeton_hache text not null
);

create table public.qz_participants (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.qz_sessions(id) on delete cascade,
  pseudo text not null check (char_length(pseudo) between 2 and 20),
  -- Clé de comparaison : minuscules et lettres accentuées françaises ramenées en minuscules,
  -- indépendamment de la locale de la base. Sert à refuser les pseudonymes identiques.
  cle text not null,
  cree_le timestamptz not null default now()
);
create unique index qz_participants_pseudo_unique on public.qz_participants (session_id, cle);

create or replace function public.qz_cle_pseudo(p_pseudo text)
returns text language sql immutable set search_path = public, pg_temp as $$
  select translate(lower(p_pseudo),
    'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÒÓÔÕÖÙÚÛÜÝŸ',
    'àáâãäåçèéêëìíîïòóôõöùúûüýÿ')
$$;

-- Réponses : la clé primaire empêche deux réponses pour une même question.
-- etape_index = indice de l'étape « question » (pas celui de la correction).
create table public.qz_reponses (
  session_id uuid not null references public.qz_sessions(id) on delete cascade,
  participant_id uuid not null references public.qz_participants(id) on delete cascade,
  etape_index integer not null,
  choix smallint not null check (choix between 0 and 3),
  recue_le timestamptz not null default now(),
  bonne boolean not null default false,
  points integer not null default 0,
  primary key (session_id, participant_id, etape_index)
);

create table public.qz_scores (
  session_id uuid not null references public.qz_sessions(id) on delete cascade,
  participant_id uuid not null references public.qz_participants(id) on delete cascade,
  total integer not null default 0,
  primary key (session_id, participant_id)
);

-- ---------- Sécurité : accès directs ----------
alter table public.qz_sessions enable row level security;
alter table public.qz_secrets enable row level security;
alter table public.qz_participants enable row level security;
alter table public.qz_reponses enable row level security;
alter table public.qz_scores enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.qz_sessions, public.qz_participants, public.qz_scores to anon, authenticated;

drop policy if exists qz_sessions_lecture on public.qz_sessions;
create policy qz_sessions_lecture on public.qz_sessions for select to anon, authenticated using (true);
drop policy if exists qz_participants_lecture on public.qz_participants;
create policy qz_participants_lecture on public.qz_participants for select to anon, authenticated using (true);
drop policy if exists qz_scores_lecture on public.qz_scores;
create policy qz_scores_lecture on public.qz_scores for select to anon, authenticated using (true);
-- Aucune politique sur qz_secrets et qz_reponses : personne ne les lit directement.

-- ---------- Fonctions internes ----------
create or replace function public.qz_jeton_hache(p_jeton text)
returns text language sql immutable set search_path = public, pg_temp as $$
  select encode(sha256(convert_to(p_jeton, 'UTF8')), 'hex')
$$;

-- Contrôle l'hôte : renvoie l'identifiant de la session si le jeton est bon, sinon erreur.
create or replace function public.qz_verifier_hote(p_code text, p_jeton text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  select s.id into v_id
  from public.qz_sessions s join public.qz_secrets k on k.session_id = s.id
  where s.code = upper(p_code) and k.jeton_hache = public.qz_jeton_hache(p_jeton);
  if v_id is null then
    raise exception 'acces_refuse' using errcode = '42501';
  end if;
  return v_id;
end $$;

-- Contenu public d'une étape : jamais de bonne réponse, sauf dans la correction.
create or replace function public.qz_payload(p_quiz jsonb, p_etape jsonb)
returns jsonb language plpgsql immutable set search_path = public, pg_temp as $$
declare
  g text := p_etape->>'genre';
  mn integer := nullif(p_etape->>'manche', '')::integer;
  qi integer := nullif(p_etape->>'index', '')::integer;
  m jsonb;
  q jsonb;
begin
  if g in ('cuvee', 'degustation') then
    m := p_quiz->'manches'->(mn - 1);
    return jsonb_strip_nulls(jsonb_build_object(
      'manche', mn,
      'nom', m->'cuvee'->>'nom',
      'domaine', m->'cuvee'->>'domaine',
      'description', m->'cuvee'->>'description',
      'consigne', m->'cuvee'->>'consigneDegustation',
      'photo', case when left(coalesce(m->'cuvee'->>'photo', ''), 8) = 'https://' then m->'cuvee'->>'photo' end
    ));
  elsif g = 'question' then
    q := p_quiz->'manches'->(mn - 1)->'questions'->qi;
    return jsonb_strip_nulls(jsonb_build_object(
      'manche', mn,
      'index', qi,
      'intitule', q->>'intitule',
      'reponses', q->'reponses',
      'chrono', (q->>'chrono')::integer,
      'difficulte', q->>'difficulte',
      'indice', q->>'indice',
      'image', case when left(coalesce(q->>'image', ''), 8) = 'https://' then q->>'image' end
    ));
  elsif g = 'correction' then
    q := p_quiz->'manches'->(mn - 1)->'questions'->qi;
    return jsonb_build_object(
      'manche', mn,
      'index', qi,
      'intitule', q->>'intitule',
      'reponses', q->'reponses',
      'bonneReponse', (q->>'bonneReponse')::integer,
      'explication', q->>'explication',
      'source', q->>'source'
    );
  end if;
  return jsonb_build_object('manche', mn);
end $$;

-- Place la session sur l'étape p_index (-1 = salle d'attente).
create or replace function public.qz_placer_etape(p_session uuid, p_index integer)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  k public.qz_secrets%rowtype;
  e jsonb;
  g text;
begin
  select * into k from public.qz_secrets where session_id = p_session;
  if p_index = -1 then
    update public.qz_sessions
       set etape_index = -1, etape_genre = null, etape_manche = null, etape_question = null,
           payload = '{}'::jsonb, etape_debut = null, chrono = null, statut = 'attente'
     where id = p_session;
    return;
  end if;
  e := k.etapes->p_index;
  g := e->>'genre';
  update public.qz_sessions
     set etape_index = p_index,
         etape_genre = g,
         etape_manche = nullif(e->>'manche', '')::integer,
         etape_question = nullif(e->>'index', '')::integer,
         payload = public.qz_payload(k.quiz, e),
         etape_debut = case when g = 'question' then now() else null end,
         chrono = case when g = 'question'
                       then (k.quiz->'manches'->((e->>'manche')::integer - 1)->'questions'->((e->>'index')::integer)->>'chrono')::integer
                       else null end,
         statut = case when g = 'fin' then 'termine' else 'en_cours' end
   where id = p_session;
end $$;

-- ---------- Fonctions publiques (appelées par l'application) ----------

-- Crée une partie. Le client envoie le quiz complet, la liste des étapes et un jeton d'hôte.
create or replace function public.qz_creer_session(p_titre text, p_quiz jsonb, p_etapes jsonb, p_hote_jeton text)
returns table (code text, session_id uuid)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  essai integer := 0;
  v_code text;
  v_id uuid;
begin
  if p_hote_jeton is null or char_length(p_hote_jeton) < 16 then
    raise exception 'jeton_trop_court';
  end if;
  if jsonb_typeof(p_quiz->'manches') <> 'array' or jsonb_array_length(p_quiz->'manches') <> 3 then
    raise exception 'quiz_invalide';
  end if;
  if jsonb_typeof(p_etapes) <> 'array' or jsonb_array_length(p_etapes) < 1 or jsonb_array_length(p_etapes) > 200 then
    raise exception 'etapes_invalides';
  end if;
  loop
    essai := essai + 1;
    v_code := (
      select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::integer, 1), '')
      from generate_series(1, 6)
    );
    exit when not exists (select 1 from public.qz_sessions s where s.code = v_code);
    if essai > 50 then raise exception 'codes_epuises'; end if;
  end loop;

  insert into public.qz_sessions (code, titre, nb_etapes)
  values (v_code, left(btrim(p_titre), 120), jsonb_array_length(p_etapes))
  returning id into v_id;

  insert into public.qz_secrets (session_id, quiz, etapes, jeton_hache)
  values (v_id, p_quiz, p_etapes, public.qz_jeton_hache(p_hote_jeton));

  return query select v_code, v_id;
end $$;

-- Un participant rejoint la partie avec un pseudonyme unique.
create or replace function public.qz_rejoindre(p_code text, p_pseudo text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  s public.qz_sessions%rowtype;
  v_pseudo text := btrim(coalesce(p_pseudo, ''));
  v_id uuid;
begin
  select * into s from public.qz_sessions where code = upper(btrim(p_code));
  if not found then raise exception 'session_introuvable'; end if;
  if s.statut = 'termine' then raise exception 'partie_terminee'; end if;
  if char_length(v_pseudo) < 2 or char_length(v_pseudo) > 20 then raise exception 'pseudo_invalide'; end if;
  if (select count(*) from public.qz_participants p where p.session_id = s.id) >= 200 then
    raise exception 'partie_complete';
  end if;
  begin
    insert into public.qz_participants (session_id, pseudo, cle)
    values (s.id, v_pseudo, public.qz_cle_pseudo(v_pseudo)) returning id into v_id;
  exception when unique_violation then
    raise exception 'pseudo_pris';
  end;
  return jsonb_build_object('participant', v_id, 'pseudo', v_pseudo);
end $$;

-- État complet vu par un participant (ou par un visiteur sans identifiant).
create or replace function public.qz_etat(p_code text, p_participant uuid default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  s public.qz_sessions%rowtype;
  v_qidx integer;
  v_moi jsonb := null;
begin
  select * into s from public.qz_sessions where code = upper(btrim(p_code));
  if not found then raise exception 'session_introuvable'; end if;
  -- Les réponses sont rangées sous l'étape « question » : pendant la correction, on regarde l'étape précédente.
  v_qidx := case when s.etape_genre = 'correction' then s.etape_index - 1 else s.etape_index end;

  if p_participant is not null then
    select jsonb_build_object(
             'id', p.id,
             'pseudo', p.pseudo,
             'total', coalesce(sc.total, 0),
             'rang', 1 + (select count(*) from public.qz_scores o where o.session_id = s.id and o.total > coalesce(sc.total, 0)),
             'choix', r.choix,
             'bonne', coalesce(r.bonne, false),
             'points', coalesce(r.points, 0)
           )
      into v_moi
      from public.qz_participants p
      left join public.qz_scores sc on sc.participant_id = p.id and sc.session_id = s.id
      left join public.qz_reponses r on r.participant_id = p.id and r.session_id = s.id and r.etape_index = v_qidx
     where p.id = p_participant and p.session_id = s.id;
  end if;

  return jsonb_build_object(
    'session', jsonb_build_object(
      'id', s.id, 'code', s.code, 'titre', s.titre, 'statut', s.statut,
      'etapeIndex', s.etape_index, 'nbEtapes', s.nb_etapes, 'genre', s.etape_genre,
      'manche', s.etape_manche, 'question', s.etape_question,
      'payload', s.payload, 'debut', s.etape_debut, 'chrono', s.chrono
    ),
    'serveur', now(),
    'participants', (select count(*) from public.qz_participants p where p.session_id = s.id),
    'joueurs', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'pseudo', p.pseudo) order by p.cree_le)
      from public.qz_participants p where p.session_id = s.id
    ), '[]'::jsonb),
    'classement', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'pseudo', p.pseudo, 'total', sc.total) order by sc.total desc, p.pseudo)
      from public.qz_scores sc join public.qz_participants p on p.id = sc.participant_id
      where sc.session_id = s.id
    ), '[]'::jsonb),
    'moi', v_moi
  );
end $$;

-- Un participant envoie sa réponse. Une seule, pendant le délai, à l'étape « question ».
create or replace function public.qz_repondre(p_code text, p_participant uuid, p_choix integer)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  s public.qz_sessions%rowtype;
begin
  select * into s from public.qz_sessions where code = upper(btrim(p_code)) for update;
  if not found then raise exception 'session_introuvable'; end if;
  if s.statut <> 'en_cours' or s.etape_genre <> 'question' then raise exception 'pas_de_question_en_cours'; end if;
  if p_choix is null or p_choix not between 0 and 3 then raise exception 'choix_invalide'; end if;
  if not exists (select 1 from public.qz_participants p where p.id = p_participant and p.session_id = s.id) then
    raise exception 'participant_inconnu';
  end if;
  -- Délai : durée du chrono + 1,5 s de marge pour le réseau.
  if now() > s.etape_debut + make_interval(secs => s.chrono) + interval '1500 milliseconds' then
    raise exception 'temps_ecoule';
  end if;
  begin
    insert into public.qz_reponses (session_id, participant_id, etape_index, choix)
    values (s.id, p_participant, s.etape_index, p_choix);
  exception when unique_violation then
    raise exception 'deja_repondu';
  end;
  return jsonb_build_object('ok', true);
end $$;

-- Hôte : passe à l'étape suivante. Quitter une question calcule les points (scoring côté serveur).
create or replace function public.qz_hote_avancer(p_code text, p_jeton text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid;
  s public.qz_sessions%rowtype;
  k public.qz_secrets%rowtype;
  r record;
  v_bonne integer;
  v_pointsMax integer;
  v_bonus boolean;
  v_chrono integer;
  v_ecoule numeric;
  v_pts integer;
begin
  v_id := public.qz_verifier_hote(p_code, p_jeton);
  select * into s from public.qz_sessions where id = v_id for update;
  select * into k from public.qz_secrets where session_id = v_id;
  if s.statut = 'termine' then raise exception 'partie_terminee'; end if;
  if s.etape_index >= s.nb_etapes - 1 then raise exception 'derniere_etape'; end if;

  if s.etape_genre = 'question' then
    v_bonne := (k.quiz->'manches'->(s.etape_manche - 1)->'questions'->(s.etape_question)->>'bonneReponse')::integer;
    v_pointsMax := (k.quiz->'bareme'->>'pointsMax')::integer;
    v_bonus := coalesce((k.quiz->'bareme'->>'bonusRapidite')::boolean, true);
    v_chrono := s.chrono;
    for r in select * from public.qz_reponses where session_id = v_id and etape_index = s.etape_index loop
      v_ecoule := greatest(0, extract(epoch from (r.recue_le - s.etape_debut)) * 1000);
      v_pts := 0;
      if r.choix = v_bonne then
        if v_bonus then
          v_pts := round(v_pointsMax * (1 - 0.5 * least(v_ecoule / (v_chrono * 1000.0), 1)))::integer;
        else
          v_pts := v_pointsMax;
        end if;
      end if;
      update public.qz_reponses
         set bonne = (r.choix = v_bonne), points = v_pts
       where session_id = v_id and participant_id = r.participant_id and etape_index = s.etape_index;
      insert into public.qz_scores (session_id, participant_id, total)
      values (v_id, r.participant_id, v_pts)
      on conflict (session_id, participant_id) do update set total = public.qz_scores.total + excluded.total;
    end loop;
  end if;

  perform public.qz_placer_etape(v_id, s.etape_index + 1);
  return jsonb_build_object('ok', true, 'etape', s.etape_index + 1);
end $$;

-- Hôte : revient d'une étape. Revenir d'une correction rouvre la question et annule ses points.
create or replace function public.qz_hote_retour(p_code text, p_jeton text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid;
  s public.qz_sessions%rowtype;
begin
  v_id := public.qz_verifier_hote(p_code, p_jeton);
  select * into s from public.qz_sessions where id = v_id for update;
  if s.statut = 'attente' or s.etape_index <= 0 then raise exception 'debut_atteint'; end if;

  if s.etape_genre = 'correction' then
    update public.qz_scores sc
       set total = sc.total - coalesce((
             select sum(r.points) from public.qz_reponses r
              where r.session_id = v_id and r.etape_index = s.etape_index - 1 and r.participant_id = sc.participant_id), 0)
     where sc.session_id = v_id;
    delete from public.qz_reponses where session_id = v_id and etape_index = s.etape_index - 1;
  end if;

  perform public.qz_placer_etape(v_id, s.etape_index - 1);
  return jsonb_build_object('ok', true, 'etape', s.etape_index - 1);
end $$;

-- Hôte : répartition des réponses pendant la question en cours.
create or replace function public.qz_hote_resultats(p_code text, p_jeton text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid;
  s public.qz_sessions%rowtype;
begin
  v_id := public.qz_verifier_hote(p_code, p_jeton);
  select * into s from public.qz_sessions where id = v_id;
  return jsonb_build_object(
    'repondus', (select count(*) from public.qz_reponses r where r.session_id = v_id and r.etape_index = s.etape_index),
    'total', (select count(*) from public.qz_participants p where p.session_id = v_id),
    'repartition', (
      select coalesce(jsonb_agg(
               (select count(*) from public.qz_reponses r where r.session_id = v_id and r.etape_index = s.etape_index and r.choix = c)
               order by c), '[0,0,0,0]'::jsonb)
      from generate_series(0, 3) as c
    )
  );
end $$;

-- Hôte : termine la partie (en cas d'arrêt anticipé).
create or replace function public.qz_hote_terminer(p_code text, p_jeton text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  v_id := public.qz_verifier_hote(p_code, p_jeton);
  update public.qz_sessions set statut = 'termine' where id = v_id;
  return jsonb_build_object('ok', true);
end $$;

-- Nettoyage : supprime les parties de plus de 3 jours (à planifier, voir docs/SUPABASE.md).
create or replace function public.qz_nettoyer()
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare n integer;
begin
  delete from public.qz_sessions where cree_le < now() - interval '3 days';
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- Droits d'exécution ----------
revoke all on function public.qz_jeton_hache(text) from public;
revoke all on function public.qz_cle_pseudo(text) from public;
revoke all on function public.qz_verifier_hote(text, text) from public;
revoke all on function public.qz_payload(jsonb, jsonb) from public;
revoke all on function public.qz_placer_etape(uuid, integer) from public;
revoke all on function public.qz_nettoyer() from public;

grant execute on function public.qz_creer_session(text, jsonb, jsonb, text) to anon, authenticated;
grant execute on function public.qz_rejoindre(text, text) to anon, authenticated;
grant execute on function public.qz_etat(text, uuid) to anon, authenticated;
grant execute on function public.qz_repondre(text, uuid, integer) to anon, authenticated;
grant execute on function public.qz_hote_avancer(text, text) to anon, authenticated;
grant execute on function public.qz_hote_retour(text, text) to anon, authenticated;
grant execute on function public.qz_hote_resultats(text, text) to anon, authenticated;
grant execute on function public.qz_hote_terminer(text, text) to anon, authenticated;

-- ---------- Temps réel ----------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.qz_sessions; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.qz_participants; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.qz_scores; exception when duplicate_object then null; end;
  end if;
end $$;
