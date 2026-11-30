-- 0132_jeu_jouer_idempotent.sql
-- jeu_jouer devient IDEMPOTENTE : un retry reseau (requete partie, reponse
-- perdue, client qui renvoie) ne doit JAMAIS debiter deux fois PRIX_PARTIE.
--
-- Principe : le client genere une CLE D'IDEMPOTENCE (uuid) par tentative de
-- partie et la renvoie telle quelle a chaque retry de cette tentative.
--   * table jeu_debits : une ligne par cle (contrainte d'unicite = cle PK) ;
--   * 1er appel : INSERT de la cle + debit atomique + memorisation de la reponse ;
--   * appel rejoue (meme cle) : AUCUN debit, on renvoie la MEME reponse.
-- Concurrence : deux appels simultanes avec la meme cle -> l'INSERT ... ON
-- CONFLICT DO NOTHING du second attend la fin de la transaction du premier
-- (index unique) : si le premier a valide, le second relit sa reponse ; s'il a
-- echoue (solde insuffisant -> exception -> rollback, la cle disparait), le
-- second retente proprement.
--
-- Retro-compatible : p_cle a une valeur par defaut NULL (ancien client PWA en
-- cache = comportement d'avant, non idempotent). Additive et idempotente.

-- =========================================================================
-- 1. Journal des debits de jeu (cle d'idempotence -> reponse memorisee).
--    Ecrit uniquement par jeu_jouer (SECURITY DEFINER) ; aucun acces API.
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.jeu_debits (
    cle       uuid        PRIMARY KEY,
    profil_id uuid        NOT NULL REFERENCES public.profils (id) ON DELETE CASCADE,
    jeu       text        NOT NULL,
    reponse   jsonb,
    cree_le   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS jeu_debits_profil_idx ON public.jeu_debits (profil_id, cree_le);

ALTER TABLE public.jeu_debits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jeu_debits FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.jeu_debits FROM PUBLIC, anon, authenticated;

-- =========================================================================
-- 2. jeu_jouer(p_profil, p_jeu, p_cle) : debit atomique ET idempotent.
--    On remplace l'ancienne signature (2 args) pour eviter toute ambiguite de
--    surcharge cote PostgREST.
-- =========================================================================
DROP FUNCTION IF EXISTS public.jeu_jouer(uuid, text);

CREATE OR REPLACE FUNCTION public.jeu_jouer(p_profil uuid, p_jeu text, p_cle uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
    v_prix    integer;
    v_monnaie integer;
    v_reponse jsonb;
    v_ligne   public.jeu_debits%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'authentification requise';
    END IF;
    IF p_jeu IS NULL OR length(btrim(p_jeu)) = 0 THEN
        RAISE EXCEPTION 'jeu_requis';
    END IF;
    IF NOT public.peut_acceder_profil(p_profil) THEN
        RAISE EXCEPTION 'acces_refuse';
    END IF;

    IF p_cle IS NOT NULL THEN
        -- Reserve la cle. Si elle existe deja (retry), on rend la reponse
        -- memorisee SANS debiter. ON CONFLICT attend une eventuelle transaction
        -- concurrente portant la meme cle.
        INSERT INTO public.jeu_debits (cle, profil_id, jeu)
        VALUES (p_cle, p_profil, p_jeu)
        ON CONFLICT (cle) DO NOTHING;

        IF NOT FOUND THEN
            SELECT * INTO v_ligne FROM public.jeu_debits WHERE cle = p_cle;
            -- Une cle n'est valable que pour SON profil et SON jeu.
            IF v_ligne.profil_id <> p_profil OR v_ligne.jeu <> p_jeu THEN
                RAISE EXCEPTION 'cle_invalide';
            END IF;
            RETURN v_ligne.reponse;
        END IF;
    END IF;

    v_prix := public._plafond('jeu_prix_partie');

    -- Debit atomique : l'UPDATE ne touche la ligne que si le solde suffit
    -- (verrou de ligne implicite). Le marqueur autorise l'ecriture de monnaie.
    PERFORM set_config('kerskol.calcul', 'on', true);
    UPDATE public.profils
       SET monnaie = monnaie - v_prix
     WHERE id = p_profil AND monnaie >= v_prix
     RETURNING monnaie INTO v_monnaie;

    IF NOT FOUND THEN
        -- L'exception annule aussi la reservation de la cle : un retry apres
        -- avoir gagne des bonbons repartira proprement.
        RAISE EXCEPTION 'pas_assez_de_bonbons'
            USING HINT = 'Il te faut plus de bonbons pour jouer.';
    END IF;

    v_reponse := jsonb_build_object('ok', true, 'prix', v_prix, 'monnaie', v_monnaie);

    IF p_cle IS NOT NULL THEN
        UPDATE public.jeu_debits SET reponse = v_reponse WHERE cle = p_cle;
    END IF;

    RETURN v_reponse;
END;
$$;
REVOKE ALL ON FUNCTION public.jeu_jouer(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.jeu_jouer(uuid, text, uuid) TO authenticated;

-- =========================================================================
-- 3. effacer_progression purge deja jeu_parties ; jeu_debits suit le profil
--    (ON DELETE CASCADE). Les cles d'une remise a zero restent inoffensives
--    (une cle n'est jamais reutilisee par le client apres succes).
-- =========================================================================

-- =========================================================================
-- 4. Enregistrement de la migration + rechargement du cache PostgREST
--    (nouvelle signature de jeu_jouer).
-- =========================================================================
INSERT INTO public.schema_migrations (version)
VALUES ('0132_jeu_jouer_idempotent')
ON CONFLICT (version) DO NOTHING;

NOTIFY pgrst, 'reload schema';
