import { useTheme } from '../contexts/ThemeContext';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="relative inline-flex items-center justify-center w-10 h-10 rounded-lg transition-all duration-300 hover:bg-accent"
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      aria-label="Toggle theme"
    >
      {/* Background animation */}
      <div className="absolute inset-0 rounded-lg bg-accent opacity-0 group-hover:opacity-100 transition-opacity" />
      
      {/* Icons container */}
      <div className="relative flex items-center justify-center">
        {theme === 'light' ? (
          <Moon className="w-5 h-5 text-yellow-500 transition-all duration-300 rotate-0" />
        ) : (
          <Sun className="w-5 h-5 text-yellow-400 transition-all duration-300 rotate-90" />
        )}
      </div>
    </button>
  );
}
