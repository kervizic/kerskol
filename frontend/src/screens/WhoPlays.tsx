import { Settings } from "lucide-react";
import { AvatarView } from "../domain/avatars";
import { avatarColor } from "../domain/avatarConfig";
import { universDef } from "../domain/univers";
import { buildAccent } from "../theme/childColors";
import { useEffectiveDark } from "../components/ChildTheme";
import { getDernierProfil } from "../lib/session";
import { ThemeToggle } from "../components/ThemeToggle";
import { Mascotte } from "../components/Mascotte";
import { IconButton, IconToolbar } from "@/components/kit";
import type { Profil } from "../lib/types";

// Selection de profil : une tuile par enfant, couleur de chaque enfant sur sa
// tuile. Refonte phase 3 : titre « Qui joue ? » et consigne (avant : 2 tuiles
// perdues au milieu d'un ecran blanc), mascotte, barre d'outils dans le flux
// (elle ne chevauche plus le bandeau), tuiles plus grandes sur iPad.
// L'acces aux reglages reste un petit bouton rond en haut a droite.
export function WhoPlays({
  profils,
  onPickChild,
  onReglages,
}: {
  profils: Profil[];
  onPickChild: (p: Profil) => void;
  onReglages: () => void;
}) {
  const dark = useEffectiveDark();
  const lastProfilId = getDernierProfil();
  return (
    <div className="kk-page">
      <header className="kk-who-top">
        <IconToolbar label="Réglages de l'appareil">
          <ThemeToggle />
          <IconButton icon={Settings} label="Réglages" onClick={onReglages} />
        </IconToolbar>
      </header>
      <main className="kk-who-main">
        <div className="kk-who-intro">
          <Mascotte expression="coucou" taille={120} decorative />
          <h1 className="kk-who-intro__titre">Qui joue ?</h1>
          <p className="kk-who-intro__consigne">Touche ton personnage pour commencer.</p>
        </div>
        <div className="kk-who">
          {profils.map((p) => {
            const u = universDef(p.univers);
            const isLast = p.id === lastProfilId;
            const color = avatarColor(p.avatar);
            const acc = buildAccent(color)[dark ? "dark" : "light"];
            return (
              <button
                key={p.id}
                className={`kk-who-tile${isLast ? " kk-who-tile--last" : ""}`}
                onClick={() => onPickChild(p)}
                style={{ ["--kk-who-accent" as string]: acc.accent, ["--kk-who-accent-text" as string]: acc.accentText }}
              >
                <span className="kk-tile__badge">
                  <span className="kk-tile__avatar kk-who-tile__avatar">
                    <AvatarView avatar={p.avatar} size={112} />
                  </span>
                  <span className="kk-tile__vignette">
                    <u.Vignette size={40} />
                  </span>
                </span>
                <span className="kk-who-tile__name">{p.surnom}</span>
                {isLast && <span className="kk-who-tile__hint">Reprendre</span>}
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
