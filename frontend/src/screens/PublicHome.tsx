import { Heart, House, Sprout } from "lucide-react";
import { GoogleButton, LegalLinks } from "../components/ui";
import { signInGoogle } from "../lib/api";
import { AvatarView } from "../domain/avatars";
import { Mascotte } from "../components/Mascotte";

// Accueil public (non connecte). Presentation courte + connexion Google parent.
// Refonte phase 3 : la mascotte (hermine) porte l'identite, la promesse est
// decoupee en 3 points lisibles (memes phrases qu'avant), 2 colonnes sur
// ordinateur et iPad paysage, une seule action : se connecter avec Google.
export function PublicHome() {
  return (
    <div className="kk-page kk-public">
      <main className="kk-public__main">
        <section className="kk-public__texte" aria-labelledby="kk-public-titre">
          <h1 id="kk-public-titre" className="kk-public__titre">Kerskol</h1>
          <p className="kk-public__slogan">La petite école à la maison</p>
          <ul className="kk-public__points">
            <li>
              <Sprout aria-hidden="true" />
              <span>Un espace simple et chaleureux pour s’entraîner au calcul, à son rythme.</span>
            </li>
            <li>
              <House aria-hidden="true" />
              <span>Le parent crée le foyer et le profil de chaque enfant, puis tend la tablette.</span>
            </li>
            <li>
              <Heart aria-hidden="true" />
              <span>On récompense l’effort, jamais on ne punit.</span>
            </li>
          </ul>
          <div className="kk-public__cta">
            <GoogleButton onClick={() => void signInGoogle()} label="Se connecter avec Google" />
            <p className="kk-public__note">
              Réservé aux parents. La connexion crée votre foyer à la première visite.
            </p>
          </div>
        </section>
        <div className="kk-public__visuel" aria-hidden="true">
          <div className="kk-public__scene">
            <Mascotte expression="lecture" taille={240} decorative className="kk-public__mascotte" />
            <span className="kk-public__avatar kk-public__avatar--1">
              <AvatarView avatar={{ forme: "goeland", couleur: "#2F855A" }} size={56} />
            </span>
            <span className="kk-public__avatar kk-public__avatar--2">
              <AvatarView avatar={{ forme: "etoile", couleur: "#E06A00" }} size={56} />
            </span>
            <span className="kk-public__avatar kk-public__avatar--3">
              <AvatarView avatar={{ forme: "robot", couleur: "#5E35B1" }} size={56} />
            </span>
          </div>
        </div>
      </main>
      <footer className="kk-public__footer">
        <LegalLinks />
      </footer>
    </div>
  );
}
