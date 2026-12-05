// File d'attente audio : joue une sequence de clips a la suite, avec de courts
// silences, et peut etre coupee a tout moment (changement d'exercice, demontage).
//
// - un seul clip joue a la fois ; les suivants s'enchainent via l'evenement
//   "ended" (et un silence gapAfterMs) ;
// - stop() annule la sequence en cours (jeton d'invalidation) ;
// - aucune exception ne remonte : une lecture refusee (iOS avant geste) ou un
//   fichier manquant est avalee, l'app continue ;
// - gestion du geste iOS : markUserActivated() est appele au 1er tap de seance.
//
// Module singleton (une seule voix a la fois dans l'app). Non teste unitairement
// (DOM/HTMLAudioElement) ; la logique PURE testee vit dans verbalize.ts /
// autoplay.ts.

export interface PlayItem {
  url: string;
  gapAfterMs?: number;
}

let token = 0; // invalide les enchainements en cours
let current: HTMLAudioElement | null = null;
let activated = false;
let ticks: ReturnType<typeof setTimeout>[] = []; // minuteries de surlignage (karaoke)

// Programme un rappel relatif a maintenant ; annule par stop().
export function scheduleTick(ms: number, fn: () => void): void {
  ticks.push(setTimeout(fn, Math.max(0, ms)));
}

function clearTicks(): void {
  for (const t of ticks) clearTimeout(t);
  ticks = [];
}

export function markUserActivated(): void {
  activated = true;
}

// ---- Deverrouillage audio au PREMIER geste (iPhone / Safari) ----------------
// Safari refuse play() hors d'un geste tant que la page n'a jamais joue de son
// sur un geste. Avant, seuls les claviers de calcul et le haut-parleur
// « activaient » la voix : en Vivre ensemble / Questionner le monde, la lecture
// auto restait muette jusqu'a un appui sur « Relire ». Desormais : n'importe quel
// toucher/clic/touche, ou que ce soit dans l'app, deverrouille l'audio, et les
// abonnes (useVoix) rejouent DANS CE GESTE la lecture auto qui attendait.

// WAV muet de 1 echantillon (en-tete standard) : sert seulement a « amorcer »
// l'element audio dans le geste. Aucun contenu sonore.
function wavMuet(): string {
  const b = [
    0x52, 0x49, 0x46, 0x46, 0x25, 0, 0, 0, 0x57, 0x41, 0x56, 0x45, // RIFF....WAVE
    0x66, 0x6d, 0x74, 0x20, 16, 0, 0, 0, 1, 0, 1, 0, // fmt , PCM, mono
    0x40, 0x1f, 0, 0, 0x40, 0x1f, 0, 0, 1, 0, 8, 0, // 8000 Hz, 8 bits
    0x64, 0x61, 0x74, 0x61, 1, 0, 0, 0, 0x80, // data, 1 echantillon (silence)
  ];
  return "data:audio/wav;base64," + btoa(String.fromCharCode(...b));
}

const abonnesGeste = new Set<() => void>();
let amorce = false;

// Abonnement : appele a CHAQUE geste (synchrone, dans le geste). Renvoie le
// desabonnement.
export function surGesteUtilisateur(fn: () => void): () => void {
  abonnesGeste.add(fn);
  return () => abonnesGeste.delete(fn);
}

// A appeler dans un gestionnaire de geste. Idempotent pour l'amorce.
export function deverrouillerAudio(amorcerWebAudio?: () => void): void {
  activated = true;
  if (!amorce) {
    amorce = true;
    try {
      const a = new Audio(wavMuet());
      a.volume = 0;
      const p = a.play();
      if (p && typeof p.catch === "function") p.catch(() => { amorce = false; });
    } catch {
      amorce = false;
    }
    amorcerWebAudio?.();
  }
  for (const fn of Array.from(abonnesGeste)) {
    try {
      fn();
    } catch {
      /* un abonne en erreur ne bloque pas les autres */
    }
  }
}

let installe = false;
// Ecoute globale (phase de capture) installee une fois au demarrage de l'app.
export function installerDeverrouillageAudio(amorcerWebAudio?: () => void): void {
  if (installe || typeof document === "undefined") return;
  installe = true;
  const h = () => deverrouillerAudio(amorcerWebAudio);
  for (const ev of ["touchend", "click", "keydown"]) document.addEventListener(ev, h, { capture: true });
}

export function isUserActivated(): boolean {
  return activated;
}

export function stop(): void {
  token++;
  clearTicks();
  if (current) {
    try {
      current.pause();
      current.src = "";
    } catch {
      /* ignore */
    }
    current = null;
  }
}

function jouerUn(url: string): Promise<void> {
  return new Promise<void>((resolve) => {
    let fini = false;
    const done = () => {
      if (fini) return;
      fini = true;
      resolve();
    };
    try {
      const a = new Audio(url);
      current = a;
      a.addEventListener("ended", done, { once: true });
      a.addEventListener("error", done, { once: true });
      const p = a.play();
      if (p && typeof p.catch === "function") p.catch(done); // lecture refusee -> on enchaine sans bloquer
    } catch {
      done();
    }
  });
}

function attendre(ms: number, monToken: number): Promise<void> {
  return new Promise<void>((resolve) => {
    if (ms <= 0) return resolve();
    setTimeout(() => resolve(), ms);
  }).then(() => {
    if (monToken !== token) return; // coupe pendant le silence
  });
}

// Joue une sequence. onItemStart(index) est appele juste avant chaque clip
// (sert a demarrer le surlignage karaoke de la phrase correspondante).
export async function playItems(
  items: PlayItem[],
  opts?: { onItemStart?: (index: number) => void }
): Promise<void> {
  stop();
  const monToken = token;
  for (let i = 0; i < items.length; i++) {
    if (monToken !== token) return; // coupe
    opts?.onItemStart?.(i);
    await jouerUn(items[i].url);
    if (monToken !== token) return;
    const gap = items[i].gapAfterMs;
    if (gap && gap > 0) await attendre(gap, monToken);
  }
}

// Confort : joue une liste d'URL avec un meme silence entre chaque.
export function playUrls(urls: string[], gapMs = 120): Promise<void> {
  return playItems(urls.map((url, i) => ({ url, gapAfterMs: i < urls.length - 1 ? gapMs : 0 })));
}

// Prechargement doux du PROCHAIN clip (mise en cache a la demande, pas tout
// precharger) : cree un element audio en preload sans le jouer.
export function precharger(urls: string[]): void {
  for (const url of urls) {
    try {
      const a = new Audio();
      a.preload = "auto";
      a.src = url;
    } catch {
      /* ignore */
    }
  }
}
