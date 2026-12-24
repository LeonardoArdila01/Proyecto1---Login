"use client";

import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  getSeasonForDate,
  NEUTRAL_MASCOT,
  SEASON_THEMES,
  type SeasonId,
} from "@/lib/seasons";
import { SeasonalMascot, type MascotMood } from "@/components/seasonal-mascot";
import { SeasonalParticles } from "@/components/seasonal-particles";

type AuthSeasonContextValue = {
  mood: MascotMood;
  setMood: (mood: MascotMood) => void;
  setLookProgress: (progress: number) => void;
  triggerCelebration: () => void;
  triggerShake: () => void;
};

const AuthSeasonContext = createContext<AuthSeasonContextValue>({
  mood: "idle",
  setMood: () => {},
  setLookProgress: () => {},
  triggerCelebration: () => {},
  triggerShake: () => {},
});

export function useAuthSeason() {
  return useContext(AuthSeasonContext);
}

export function AuthSeasonShell({
  backHref,
  backLabel,
  title,
  subtitle,
  children,
}: {
  backHref: string;
  backLabel: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  // Calculamos la fecha solo tras montar en el navegador para evitar diferencias SSR/cliente
  // y cumplir con cacheComponents de Next.js 16.
  const [seasonId, setSeasonId] = useState<SeasonId | null>(null);
  const [mood, setMood] = useState<MascotMood>("idle");
  const [lookProgress, setLookProgress] = useState(0);
  const [celebrateKey, setCelebrateKey] = useState(0);
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    startTransition(() => {
      setSeasonId(getSeasonForDate(new Date()));
    });
  }, []);

  const triggerCelebration = useCallback(() => {
    setMood("happy");
    setCelebrateKey((k) => k + 1);
  }, []);

  const triggerShake = useCallback(() => {
    setMood("error");
    setShaking(false);
    requestAnimationFrame(() => {
      setShaking(true);
    });
  }, []);

  const theme = seasonId ? SEASON_THEMES[seasonId] : null;

  const ctxValue = useMemo<AuthSeasonContextValue>(
    () => ({
      mood,
      setMood,
      setLookProgress,
      triggerCelebration,
      triggerShake,
    }),
    [mood, triggerCelebration, triggerShake],
  );

  const cssVars: CSSProperties = theme
    ? ({
        "--season-from": theme.accentFrom,
        "--season-to": theme.accentTo,
        "--season-soft": theme.accentSoft,
      } as CSSProperties)
    : {};

  return (
    <AuthSeasonContext.Provider value={ctxValue}>
      <main
        style={cssVars}
        className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12"
      >
        {/* Capa de luz ambiental de la temporada */}
        {theme && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-700"
            style={{
              backgroundImage: `
                radial-gradient(at 14% 12%, ${theme.backdrop[0]} 0px, transparent 52%),
                radial-gradient(at 86% 18%, ${theme.backdrop[1]} 0px, transparent 50%),
                radial-gradient(at 50% 90%, ${theme.backdrop[2]} 0px, transparent 54%)
              `,
            }}
          />
        )}

        {/* Partículas animadas interactivas */}
        {theme && (
          <SeasonalParticles theme={theme} celebrateKey={celebrateKey} />
        )}

        <div
          onAnimationEnd={() => setShaking(false)}
          className={`surface-card relative z-10 w-full max-w-md rounded-2xl p-8 ${
            shaking ? "animate-auth-shake" : ""
          }`}
        >
          {/* Franja superior decorativa de temporada */}
          <div
            aria-hidden="true"
            className="btn-seasonal absolute inset-x-0 top-0 h-1.5 rounded-t-2xl"
          />

          <div className="mb-5">
            <div className="flex items-center justify-between gap-2">
              <Link
                href={backHref}
                className="text-xs font-medium uppercase tracking-wider text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                {backLabel}
              </Link>

              {theme && (
                <span className="inline-flex items-center gap-1 rounded-full border border-stone-200/90 bg-white/75 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900/75 dark:text-slate-200">
                  <span aria-hidden="true">{theme.emoji}</span>
                  <span>{theme.label}</span>
                </span>
              )}
            </div>

            <SeasonalMascot
              look={theme ? theme.mascot : NEUTRAL_MASCOT}
              mood={mood}
              lookProgress={lookProgress}
            />

            <h1 className="text-center text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {title}
            </h1>
            <p className="mt-1 text-center text-sm text-zinc-600 dark:text-zinc-400">
              {theme ? `${theme.greeting} · ${subtitle}` : subtitle}
            </p>
          </div>

          {children}
        </div>
      </main>
    </AuthSeasonContext.Provider>
  );
}
