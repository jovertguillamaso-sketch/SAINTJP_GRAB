import { Moon, Sun } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useApp();
  const isDark = theme === "dark";

  return (
    <div className="theme-switch" role="group" aria-label="Color mode">
      <button type="button" aria-pressed={!isDark} onClick={() => isDark && toggleTheme()}><Sun size={14} /> Light</button>
      <button type="button" aria-pressed={isDark} onClick={() => !isDark && toggleTheme()}><Moon size={14} /> Dark</button>
    </div>
  );
}
