import { Sun, Moon } from "lucide-react";
import { useTheme } from "../hooks/useTheme";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg bg-estate-light-gray hover:bg-estate-green-primary/10 border border-estate-light transition-all duration-200 group dark:neon-border dark:neon-hover dark:neon-focus"
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      {theme === 'light' ? (
        <Moon className="w-5 h-5 text-estate-primary group-hover:text-estate-green-primary transition-colors dark:text-estate-green-primary dark:neon-text" />
      ) : (
        <Sun className="w-5 h-5 text-estate-primary group-hover:text-estate-green-primary transition-colors dark:text-estate-green-primary dark:neon-text" />
      )}
    </button>
  );
} 