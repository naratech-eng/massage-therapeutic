'use client';

import React from 'react';
import { useTheme } from './ThemeContext';
import { Sun, Moon, Laptop } from 'lucide-react';

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="inline-flex items-center p-1 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs">
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-label="Light theme"
        title="Light theme"
        className={`p-1.5 rounded-md transition ${
          theme === 'light'
            ? 'bg-white dark:bg-stone-700 text-amber-600 shadow-xs'
            : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
        }`}
      >
        <Sun className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-label="Dark theme"
        title="Dark theme"
        className={`p-1.5 rounded-md transition ${
          theme === 'dark'
            ? 'bg-white dark:bg-stone-700 text-emerald-400 shadow-xs'
            : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
        }`}
      >
        <Moon className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={() => setTheme('system')}
        aria-label="System theme"
        title="Follow system theme"
        className={`p-1.5 rounded-md transition flex items-center gap-1 ${
          theme === 'system'
            ? 'bg-white dark:bg-stone-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
            : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
        }`}
      >
        <Laptop className="w-3.5 h-3.5" />
        <span className="text-[10px] hidden sm:inline font-medium">Auto</span>
      </button>
    </div>
  );
}
