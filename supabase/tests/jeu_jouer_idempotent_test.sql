-- jeu_jouer_idempotent_test.sql
-- Migration 0132 : jeu_jouer est IDEMPOTENTE par cle client.
--   * double appel avec la meme cle = UN SEUL debit, meme reponse ;
--   * deux cles differentes = deux debits ;
--   * solde insuffisant : exception, la cle n'est PAS consommee (un retry
--     apres avoir gagne des bonbons debite normalement) ;
--   * une cle ne sert qu'a son profil / son jeu ;
--   * sans cle (ancien client) : comportement d'avant (debit a chaque appel).
-- Transaction ROLLBACK : aucune donnee de test ne subsiste.

BEGIN;

CREATE TABLE _res (id serial PRIMARY KEY, nom text, ok boolean, detail text);
CREATE FUNCTION _rec(p_nom text, p_ok boolean, p_detail text DEFAULT '')
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public, pg_temp AS
$$ INSERT INTO public._res (nom, ok, detail) VALUES (p_nom, p_ok, p_detail); $$;
GRANT INSERT ON public._res TO authenticated;
GRANT USAGE ON SEQUENCE public._res_id_seq TO authenticated;

\set uA '33333333-3333-3333-3333-333333333332'
\set pA 'b0000132-0000-0000-0000-000000000001'
\set pB 'b0000132-0000-0000-0000-000000000002'
\set k1 'a1320000-0000-0000-0000-000000000001'
\set k2 'a1320000-0000-0000-0000-000000000002'
\set k3 'a1320000-0000-0000-0000-000000000003'
\set claimsA '{"sub":"33333333-3333-3333-3333-333333333332","role":"authenticated"}'

INSERT INTO auth.users (id, email, created_at) VALUES (:'uA', 'jeu132@example.test', now());
INSERT INTO foyers (id) VALUES ('bbbb0132-0000-0000-0000-000000000000');
INSERT INTO membres_foyer (foyer_id, user_id) VALUES ('bbbb0132-0000-0000-0000-000000000000', :'uA');
SELECT set_config('kerskol.calcul', 'on', true);
INSERT INTO profils (id, foyer_id, surnom, classe, monnaie)
VALUES (:'pA', 'bbbb0132-0000-0000-0000-000000000000', 'JeuA', 'CE2', 35),
       (:'pB', 'bbbb0132-0000-0000-0000-000000000000', 'JeuB', 'CE2', 5);
SELECT set_config('kerskol.calcul', '', true);

SET ROLE authenticated;
SET request.jwt.claims = :'claimsA';

-- A. Double appel, meme cle : un seul debit (35 -> 25), meme reponse.
CREATE TEMP TABLE _r1 AS SELECT public.jeu_jouer(:'pA'::uuid, 'les-briques', :'k1'::uuid) AS r;
CREATE TEMP TABLE _r2 AS SELECT public.jeu_jouer(:'pA'::uuid, 'les-briques', :'k1'::uuid) AS r;
SELECT _rec('A_premier_appel_debite',
    ((SELECT r FROM _r1) ->> 'monnaie')::int = 25, (SELECT r::text FROM _r1));
SELECT _rec('A_rejeu_meme_reponse',
    (SELECT r FROM _r1) = (SELECT r FROM _r2), (SELECT r::text FROM _r2));

RESET ROLE;
SELECT _rec('A_un_seul_debit',
    (SELECT monnaie FROM public.profils WHERE id = :'pA') = 25,
    'monnaie = ' || (SELECT monnaie FROM public.profils WHERE id = :'pA'));
SELECT _rec('A_une_seule_cle', (SELECT count(*) FROM public.jeu_debits WHERE profil_id = :'pA') = 1);
SET ROLE authenticated;
SET request.jwt.claims = :'claimsA';

-- B. Nouvelle cle = nouvelle partie = nouveau debit (25 -> 15).
SELECT _rec('B_autre_cle_debite',
    (public.jeu_jouer(:'pA'::uuid, 'les-briques', :'k2'::uuid) ->> 'monnaie')::int = 15);

-- C. La cle k1 ne sert ni a un autre jeu ni a un autre profil.
DO $$
BEGIN
    PERFORM public.jeu_jouer('b0000132-0000-0000-0000-000000000001'::uuid, 'relie-les-fruits',
                             'a1320000-0000-0000-0000-000000000001'::uuid);
    PERFORM _rec('C_cle_autre_jeu_refusee', false, 'aucune exception');
EXCEPTION WHEN OTHERS THEN
    PERFORM _rec('C_cle_autre_jeu_refusee', SQLERRM = 'cle_invalide', SQLERRM);
END $$;
DO $$
BEGIN
    PERFORM public.jeu_jouer('b0000132-0000-0000-0000-000000000002'::uuid, 'les-briques',
                             'a1320000-0000-0000-0000-000000000001'::uuid);
    PERFORM _rec('C_cle_autre_profil_refusee', false, 'aucune exception');
EXCEPTION WHEN OTHERS THEN
    PERFORM _rec('C_cle_autre_profil_refusee', SQLERRM = 'cle_invalide', SQLERRM);
END $$;

-- D. Solde insuffisant (pB = 5) : exception, cle non consommee.
DO $$
BEGIN
    PERFORM public.jeu_jouer('b0000132-0000-0000-0000-000000000002'::uuid, 'les-briques',
                             'a1320000-0000-0000-0000-000000000003'::uuid);
    PERFORM _rec('D_solde_insuffisant_leve', false, 'aucune exception');
EXCEPTION WHEN OTHERS THEN
    PERFORM _rec('D_solde_insuffisant_leve', SQLERRM = 'pas_assez_de_bonbons', SQLERRM);
END $$;

RESET ROLE;
SELECT _rec('D_cle_non_consommee', NOT EXISTS (SELECT 1 FROM public.jeu_debits WHERE cle = :'k3'));
SELECT set_config('kerskol.calcul', 'on', true);
UPDATE public.profils SET monnaie = 12 WHERE id = :'pB';
SELECT set_config('kerskol.calcul', '', true);
SET ROLE authenticated;
SET request.jwt.claims = :'claimsA';
SELECT _rec('D_retry_apres_gain_debite',
    (public.jeu_jouer(:'pB'::uuid, 'les-briques', :'k3'::uuid) ->> 'monnaie')::int = 2);
SELECT _rec('D_retry_rejoue_sans_debit',
    (public.jeu_jouer(:'pB'::uuid, 'les-briques', :'k3'::uuid) ->> 'monnaie')::int = 2);

-- E. Sans cle (ancien client) : debit a chaque appel (15 -> 5).
SELECT _rec('E_sans_cle_debite',
    (public.jeu_jouer(:'pA'::uuid, 'les-briques') ->> 'monnaie')::int = 5);

-- F. La table des cles n'est pas lisible par l'API.
DO $$
BEGIN
    PERFORM 1 FROM public.jeu_debits LIMIT 1;
    PERFORM _rec('F_jeu_debits_inaccessible', false, 'lecture autorisee');
EXCEPTION WHEN insufficient_privilege THEN
    PERFORM _rec('F_jeu_debits_inaccessible', true);
END $$;

RESET ROLE;
SELECT _rec('E_solde_final',
    (SELECT monnaie FROM public.profils WHERE id = :'pA') = 5 AND
    (SELECT monnaie FROM public.profils WHERE id = :'pB') = 2);

-- =========================================================================
-- Rapport
-- =========================================================================
SELECT id, CASE WHEN ok THEN 'PASS' ELSE 'FAIL' END AS resultat, nom, detail
  FROM _res ORDER BY id;
DO $$
DECLARE v_fail int;
BEGIN
    SELECT count(*) INTO v_fail FROM _res WHERE NOT ok;
    RAISE NOTICE '=== % test(s) en echec sur % ===', v_fail, (SELECT count(*) FROM _res);
    IF v_fail > 0 THEN RAISE EXCEPTION 'TESTS EN ECHEC : %', v_fail; END IF;
END $$;

ROLLBACK;
