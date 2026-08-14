import React from 'react';
import { Sparkles, MessageSquare, Sliders, Sun, Moon, Navigation } from 'lucide-react';

interface HeaderProps {
  isCustomMode: boolean;
  onToggleCustomMode: () => void;
  onOpenChat: () => void;
  isGenerating: boolean;
  aiSource: 'gemini' | 'heuristic' | 'fallback';
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isCustomMode,
  onToggleCustomMode,
  onOpenChat,
  isGenerating,
  aiSource,
  isDarkMode,
  onToggleDarkMode,
}) => {
  return (
    <header className="bg-white dark:bg-[#161b26] border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 shadow-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Left: Brand Identity with Minimal 'P' / Pilot Mark */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 dark:bg-indigo-600 text-white flex items-center justify-center font-black tracking-tight shadow-xs shrink-0 select-none">
            {/* Minimalist Stylized 'P' Pilot Mark */}
            <span className="text-xl font-black font-mono tracking-tighter text-white">
              P
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-black tracking-tight text-slate-900 dark:text-slate-100 uppercase">
                CGPA Pilot
              </h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase tracking-wider border border-slate-200 dark:border-slate-700">
                RUET Edition
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/80 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                {aiSource === 'gemini' ? 'Gemini AI Powered' : 'Smart Heuristic Engine'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Your week, prioritized by what's actually at risk.
            </p>
          </div>
        </div>

        {/* Right: Controls (Dark Mode Toggle, Seed Mode Toggle, Advisor Chat Trigger) */}
        <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
          
          {/* Dark / Light Mode Toggle Button */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 bg-slate-100 hover:bg-slate-200/80 dark:bg-[#1c2333] dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle theme"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          {/* Mode Switcher Toggle */}
          <div className="bg-slate-100 dark:bg-[#1c2333] p-1 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center">
            <button
              type="button"
              onClick={() => isCustomMode && onToggleCustomMode()}
              className={`px-3 py-1 text-xs font-bold uppercase rounded-md transition-all cursor-pointer ${
                !isCustomMode
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              RUET Seed Data
            </button>
            <button
              type="button"
              onClick={() => !isCustomMode && onToggleCustomMode()}
              className={`px-3 py-1 text-xs font-bold uppercase rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                isCustomMode
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Sliders className="w-3 h-3" />
              <span>Custom Input</span>
            </button>
          </div>

          {/* Ask AI Advisor Button */}
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition-all cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>AI Advisor</span>
          </button>

        </div>

      </div>
    </header>
  );
};

