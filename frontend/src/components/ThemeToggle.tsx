import { useState } from "react";
import { Moon, Sun, SunMoon } from "lucide-react";
import { cycleMode, getMode, type ThemeMode } from "../theme/mode";
import { IconButton } from "./kit/IconButton";

const LABEL: Record<ThemeMode, string> = {
  auto: "Thème : automatique (suit l’appareil). Cliquer pour le thème clair.",
  light: "Thème : clair. Cliquer pour le thème sombre.",
  dark: "Thème : sombre. Cliquer pour automatique.",
};

const ICON = { auto: SunMoon, light: Sun, dark: Moon } as const;

export function ThemeToggle() {
  const [mode, setModeState] = useState<ThemeMode>(getMode());
  return <IconButton icon={ICON[mode]} label={LABEL[mode]} onClick={() => setModeState(cycleMode())} />;
}
