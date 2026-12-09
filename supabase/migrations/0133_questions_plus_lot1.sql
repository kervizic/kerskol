-- 0133_questions_plus_lot1.sql
-- QUESTIONS-PLUS, LOT 1 (09/12) : 32 questions de plus pour chacune des deux
-- notions qu'Iris voit le plus (8 de plus par niveau, 2 -> 10) :
--   EMC.REPUBLIQUE.DROITS  les droits de l'enfant (et les devoirs de l'eleve) ;
--   QM.VIVANT.CHAINES      qui mange quoi ? les chaines alimentaires.
--
-- Miroir EXACT de emc/republique.ts et qm/vivant.ts (cles en -c a -j ; -a et -b
-- existent deja). Le juge verif_qm (op 'qm', SERVEUR SEUL JUGE) lit ces lignes
-- par cle : sans elles, les nouvelles questions seraient comptees fausses.
--
-- ADDITIVE et IDEMPOTENTE : aucune colonne, aucune competence, aucun exercice
-- ne change ; seulement des lignes qm_item. Rollback (verifier d'abord qu'aucune
-- reponse enregistree ne pointe vers ces cles) :
--   DELETE FROM public.qm_item WHERE competence IN ('EMC.REPUBLIQUE.DROITS','QM.VIVANT.CHAINES')
--      AND cle ~ '-n[1-4]-[c-j]$';
--   DELETE FROM public.schema_migrations WHERE version = '0133_questions_plus_lot1';

INSERT INTO public.qm_item (cle, competence, niveau, format, attendu) VALUES
    ('emc-rep-dro-n1-c', 'EMC.REPUBLIQUE.DROITS', 1, 'qcm', 'un nom et un prénom'),
    ('emc-rep-dro-n1-d', 'EMC.REPUBLIQUE.DROITS', 1, 'qcm', 'être soignée'),
    ('emc-rep-dro-n1-e', 'EMC.REPUBLIQUE.DROITS', 1, 'qcm', 'oui, c''est un droit'),
    ('emc-rep-dro-n1-f', 'EMC.REPUBLIQUE.DROITS', 1, 'qcm', 'oui, elle peut s''exprimer'),
    ('emc-rep-dro-n1-g', 'EMC.REPUBLIQUE.DROITS', 1, 'qcm', 'tous les enfants'),
    ('emc-rep-dro-n1-h', 'EMC.REPUBLIQUE.DROITS', 1, 'qcm', 'arriver à l''heure'),
    ('emc-rep-dro-n1-i', 'EMC.REPUBLIQUE.DROITS', 1, 'qcm', 'un droit'),
    ('emc-rep-dro-n1-j', 'EMC.REPUBLIQUE.DROITS', 1, 'qcm', 'les adultes'),
    ('emc-rep-dro-n2-c', 'EMC.REPUBLIQUE.DROITS', 2, 'tri', 'avoir un nom=un droit;vivre avec sa famille=un droit;être à l''heure=un devoir;prendre soin des livres=un devoir;ranger sa place=un devoir'),
    ('emc-rep-dro-n2-d', 'EMC.REPUBLIQUE.DROITS', 2, 'qcm', 'le droit à une nationalité'),
    ('emc-rep-dro-n2-e', 'EMC.REPUBLIQUE.DROITS', 2, 'qcm', 'la Convention des droits de l''enfant'),
    ('emc-rep-dro-n2-f', 'EMC.REPUBLIQUE.DROITS', 2, 'qcm', 'le droit d''être soigné'),
    ('emc-rep-dro-n2-g', 'EMC.REPUBLIQUE.DROITS', 2, 'tri', 'être protégé=un droit de l''enfant;aller à l''école=un droit de l''enfant;vivre en famille=un droit de l''enfant;avoir le dernier jeu vidéo=pas un droit;manger des bonbons tous les jours=pas un droit'),
    ('emc-rep-dro-n2-h', 'EMC.REPUBLIQUE.DROITS', 2, 'qcm', 'pouvoir donner son avis'),
    ('emc-rep-dro-n2-i', 'EMC.REPUBLIQUE.DROITS', 2, 'qcm', 'en prendre soin et le rendre'),
    ('emc-rep-dro-n2-j', 'EMC.REPUBLIQUE.DROITS', 2, 'qcm', 'le droit aux loisirs'),
    ('emc-rep-dro-n3-c', 'EMC.REPUBLIQUE.DROITS', 3, 'qcm', 'oui, comme tous les enfants'),
    ('emc-rep-dro-n3-d', 'EMC.REPUBLIQUE.DROITS', 3, 'tri', 'dire ce qu''on pense=un droit;être protégé par les adultes=un droit;avoir à manger chaque jour=un droit;écouter quand un camarade parle=un devoir;ranger le matériel de la classe=un devoir'),
    ('emc-rep-dro-n3-e', 'EMC.REPUBLIQUE.DROITS', 3, 'qcm', 'l''écrire et la donner à la maîtresse'),
    ('emc-rep-dro-n3-f', 'EMC.REPUBLIQUE.DROITS', 3, 'qcm', 'il en parle à un adulte de confiance'),
    ('emc-rep-dro-n3-g', 'EMC.REPUBLIQUE.DROITS', 3, 'qcm', 'non, tous les enfants peuvent jouer'),
    ('emc-rep-dro-n3-h', 'EMC.REPUBLIQUE.DROITS', 3, 'ordre', 'Lina a de la fièvre>Papa appelle le médecin>Le médecin soigne Lina>Lina retourne à l''école'),
    ('emc-rep-dro-n3-i', 'EMC.REPUBLIQUE.DROITS', 3, 'qcm', 'l''écouter jusqu''au bout'),
    ('emc-rep-dro-n3-j', 'EMC.REPUBLIQUE.DROITS', 3, 'qcm', 'le droit de donner son avis'),
    ('emc-rep-dro-n4-c', 'EMC.REPUBLIQUE.DROITS', 4, 'texte', 'soigné'),
    ('emc-rep-dro-n4-d', 'EMC.REPUBLIQUE.DROITS', 4, 'texte', 'jouer'),
    ('emc-rep-dro-n4-e', 'EMC.REPUBLIQUE.DROITS', 4, 'texte', 'nom'),
    ('emc-rep-dro-n4-f', 'EMC.REPUBLIQUE.DROITS', 4, 'texte', 'égalité'),
    ('emc-rep-dro-n4-g', 'EMC.REPUBLIQUE.DROITS', 4, 'texte', 'enfant'),
    ('emc-rep-dro-n4-h', 'EMC.REPUBLIQUE.DROITS', 4, 'texte', 'famille'),
    ('emc-rep-dro-n4-i', 'EMC.REPUBLIQUE.DROITS', 4, 'tri', 'être protégé=un droit;avoir un nom=un droit;se reposer=un droit;respecter les adultes de l''école=un devoir;lever le doigt pour parler=un devoir;prendre soin des jeux de la cour=un devoir'),
    ('emc-rep-dro-n4-j', 'EMC.REPUBLIQUE.DROITS', 4, 'ordre', 'Jade a une idée>Jade lève le doigt>Jade explique son idée>La classe donne son avis'),
    ('qm-viv-cha-n1-c', 'QM.VIVANT.CHAINES', 1, 'qcm', 'de l''herbe'),
    ('qm-viv-cha-n1-d', 'QM.VIVANT.CHAINES', 1, 'qcm', 'le loup'),
    ('qm-viv-cha-n1-e', 'QM.VIVANT.CHAINES', 1, 'qcm', 'le cheval'),
    ('qm-viv-cha-n1-f', 'QM.VIVANT.CHAINES', 1, 'qcm', 'herbivore'),
    ('qm-viv-cha-n1-g', 'QM.VIVANT.CHAINES', 1, 'qcm', 'carnivore'),
    ('qm-viv-cha-n1-h', 'QM.VIVANT.CHAINES', 1, 'qcm', 'l''herbe'),
    ('qm-viv-cha-n1-i', 'QM.VIVANT.CHAINES', 1, 'qcm', 'des feuilles de salade'),
    ('qm-viv-cha-n1-j', 'QM.VIVANT.CHAINES', 1, 'qcm', 'des mouches'),
    ('qm-viv-cha-n2-c', 'QM.VIVANT.CHAINES', 2, 'tri', 'le mouton=herbivore;le tigre=carnivore;la girafe=herbivore;le requin=carnivore;la chèvre=herbivore'),
    ('qm-viv-cha-n2-d', 'QM.VIVANT.CHAINES', 2, 'qcm', 'le sanglier'),
    ('qm-viv-cha-n2-e', 'QM.VIVANT.CHAINES', 2, 'qcm', 'est mangé par'),
    ('qm-viv-cha-n2-f', 'QM.VIVANT.CHAINES', 2, 'qcm', 'la salade'),
    ('qm-viv-cha-n2-g', 'QM.VIVANT.CHAINES', 2, 'tri', 'l''herbe=plante;la sauterelle=animal;la salade=plante;la limace=animal'),
    ('qm-viv-cha-n2-h', 'QM.VIVANT.CHAINES', 2, 'qcm', 'le mulot'),
    ('qm-viv-cha-n2-i', 'QM.VIVANT.CHAINES', 2, 'qcm', 'des insectes'),
    ('qm-viv-cha-n2-j', 'QM.VIVANT.CHAINES', 2, 'qcm', 'omnivore'),
    ('qm-viv-cha-n3-c', 'QM.VIVANT.CHAINES', 3, 'ordre', 'les graines>le mulot>la chouette'),
    ('qm-viv-cha-n3-d', 'QM.VIVANT.CHAINES', 3, 'ordre', 'la salade>la limace>le hérisson'),
    ('qm-viv-cha-n3-e', 'QM.VIVANT.CHAINES', 3, 'ordre', 'l''herbe>la sauterelle>la grenouille'),
    ('qm-viv-cha-n3-f', 'QM.VIVANT.CHAINES', 3, 'ordre', 'les algues>le petit poisson>le gros poisson'),
    ('qm-viv-cha-n3-g', 'QM.VIVANT.CHAINES', 3, 'qcm', 'les sauterelles n''ont plus à manger'),
    ('qm-viv-cha-n3-h', 'QM.VIVANT.CHAINES', 3, 'tri', 'le cheval=herbivore;le lion=carnivore;le cochon=omnivore;la girafe=herbivore;la chouette=carnivore;l''ours brun=omnivore'),
    ('qm-viv-cha-n3-i', 'QM.VIVANT.CHAINES', 3, 'qcm', 'une plante'),
    ('qm-viv-cha-n3-j', 'QM.VIVANT.CHAINES', 3, 'qcm', 'le hérisson'),
    ('qm-viv-cha-n4-c', 'QM.VIVANT.CHAINES', 4, 'texte', 'carnivore'),
    ('qm-viv-cha-n4-d', 'QM.VIVANT.CHAINES', 4, 'texte', 'herbivore'),
    ('qm-viv-cha-n4-e', 'QM.VIVANT.CHAINES', 4, 'texte', 'omnivore'),
    ('qm-viv-cha-n4-f', 'QM.VIVANT.CHAINES', 4, 'texte', 'mangé'),
    ('qm-viv-cha-n4-g', 'QM.VIVANT.CHAINES', 4, 'texte', 'herbe'),
    ('qm-viv-cha-n4-h', 'QM.VIVANT.CHAINES', 4, 'ordre', 'l''herbe>la sauterelle>la grenouille>le serpent>l''aigle'),
    ('qm-viv-cha-n4-i', 'QM.VIVANT.CHAINES', 4, 'tri', 'l''herbe=plante;la salade=plante;le mouton=herbivore;le lapin=herbivore;le loup=carnivore;la chouette=carnivore'),
    ('qm-viv-cha-n4-j', 'QM.VIVANT.CHAINES', 4, 'tri', 'la vache=herbivore;le lapin=herbivore;l''escargot=herbivore;le tigre=carnivore;l''araignée=carnivore;le requin=carnivore')
ON CONFLICT (cle) DO UPDATE SET competence=EXCLUDED.competence, niveau=EXCLUDED.niveau,
    format=EXCLUDED.format, attendu=EXCLUDED.attendu;

INSERT INTO public.schema_migrations (version)
VALUES ('0133_questions_plus_lot1')
ON CONFLICT (version) DO NOTHING;
