import { useState } from 'react';
import { ArrowLeft, ArrowRight, BellRing, MessageSquare, Moon, ShieldCheck, Sun } from 'lucide-react';
import { LanguageCode, ThemeMode } from '../types';
import { BrandMark } from '../components/BrandMark';

interface OnboardingScreenProps {
  theme: ThemeMode;
  language: LanguageCode;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeLanguage: (language: LanguageCode) => void;
  onFinish: () => void;
}

const STEPS = [
  {
    title: 'Type or speak naturally',
    description:
      'Enter multiple tasks in a single sentence using English, Roman Urdu, or Urdu. JANAN AI separates them, extracts dates and times, and asks before assuming missing details.',
    icon: MessageSquare,
    example: '“Kal 9 baje university jana hai aur 4 baje assignment complete karna hai.”',
  },
  {
    title: 'Never miss what matters',
    description:
      'Set multiple reminders per task—30 minutes before, 10 minutes before, or right on time—with snooze, vibration, and custom alert tones.',
    icon: BellRing,
    example: '4:30 PM · 4:50 PM · 5:00 PM alert sequence',
  },
  {
    title: 'Choose your workspace preferences',
    description:
      'Pick your preferred theme and language now. You can update these anytime from Settings.',
    icon: ShieldCheck,
    example: null,
  },
];

const LANGUAGES: Array<{ code: LanguageCode; label: string; sample: string }> = [
  { code: 'en', label: 'English', sample: 'Tomorrow at 9 AM university' },
  { code: 'ur-rom', label: 'Roman Urdu', sample: 'Kal 9 baje university' },
  { code: 'ur', label: 'Urdu', sample: 'کل صبح 9 بجے یونیورسٹی' },
];

export function OnboardingScreen({
  theme,
  language,
  onChangeTheme,
  onChangeLanguage,
  onFinish,
}: OnboardingScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const current = STEPS[stepIndex];
  const Icon = current.icon;
  const isLast = stepIndex === STEPS.length - 1;

  return (
    <div className="min-h-screen bg-[#f6f7f9] dark:bg-[#0b0e14] text-slate-900 dark:text-slate-100 flex flex-col justify-between p-6 sm:p-10">
      <div className="flex items-center justify-between max-w-3xl w-full mx-auto">
        <BrandMark />
        <button
          type="button"
          onClick={onFinish}
          className="text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors whitespace-nowrap"
        >
          Skip setup
        </button>
      </div>

      <div className="max-w-xl w-full mx-auto my-12 animate-janan-in" key={stepIndex}>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 font-mono-num">
          <span>Step {stepIndex + 1} of {STEPS.length}</span>
          <span aria-hidden="true">·</span>
          <span>Getting started</span>
        </div>

        <div className="mt-6 h-12 w-12 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
          <Icon className="h-6 w-6" />
        </div>

        <h1 className="mt-5 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
          {current.title}
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          {current.description}
        </p>

        {current.example && (
          <div className="mt-6 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] text-sm text-slate-700 dark:text-slate-300">
            {current.example}
          </div>
        )}

        {isLast && (
          <div className="mt-8 space-y-6">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
                Appearance
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onChangeTheme('dark')}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-medium transition-colors ${
                    theme === 'dark'
                      ? 'border-indigo-600 bg-indigo-600/10 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  <span>Dark Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTheme('light')}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-medium transition-colors ${
                    theme === 'light'
                      ? 'border-indigo-600 bg-indigo-600/10 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  <span>Light Mode</span>
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
                Preferred Assistant Language
              </p>
              <div className="grid sm:grid-cols-3 gap-3">
                {LANGUAGES.map((item) => {
                  const selected = language === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => onChangeLanguage(item.code)}
                      className={`text-left p-3.5 rounded-xl border transition-colors ${
                        selected
                          ? 'border-indigo-600 bg-indigo-600/10 text-indigo-900 dark:border-indigo-500 dark:bg-indigo-500/15 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.sample}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="max-w-3xl w-full mx-auto flex items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-6">
        <div className="flex items-center gap-2">
          {STEPS.map((step, idx) => (
            <button
              key={step.title}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Go to step ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex
                  ? 'w-8 bg-indigo-600 dark:bg-indigo-500'
                  : 'w-2 bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-3">
          {stepIndex > 0 && (
            <button
              type="button"
              onClick={() => setStepIndex((prev) => prev - 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
          )}

          <button
            type="button"
            onClick={isLast ? onFinish : () => setStepIndex((prev) => prev + 1)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <span>{isLast ? 'Open Dashboard' : 'Next'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
