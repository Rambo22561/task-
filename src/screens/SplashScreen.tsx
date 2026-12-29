import { useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';

interface SplashScreenProps {
  onContinue: () => void;
}

export function SplashScreen({ onContinue }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(onContinue, 2200);
    return () => window.clearTimeout(timer);
  }, [onContinue]);

  return (
    <div className="min-h-screen bg-[#f6f7f9] dark:bg-[#0b0e14] text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-6">
      <div className="animate-janan-in flex flex-col items-center text-center max-w-md">
        <BrandMark className="scale-125 mb-8" />

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
          Your day, organized by conversation
        </h1>
        <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Smart task management, voice scheduling, and timely reminders in English, Roman Urdu, and Urdu.
        </p>

        <div className="mt-10 w-44 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div className="h-full w-2/3 rounded-full bg-indigo-600 transition-all duration-1000" />
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 transition-colors whitespace-nowrap"
        >
          <span>Continue</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
