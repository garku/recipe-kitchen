import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Mic,
  MicOff,
  Play,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Recipe, UnitSystem } from '../types';
import {
  convertTempsInText,
  extractStepTimers,
  formatScaledIngredient,
} from '../utils/culinary';

interface Props {
  recipe: Recipe | null;
  servings: number;
  unitSystem: UnitSystem;
  onClose: () => void;
  onStartTimer: (label: string, seconds: number, recipeTitle: string) => void;
  onMarkCooked: (recipeId: string) => void;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const CookModeModal: React.FC<Props> = ({
  recipe,
  servings,
  unitSystem,
  onClose,
  onStartTimer,
  onMarkCooked,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [showIngredients, setShowIngredients] = useState(true);
  const [checkedIngs, setCheckedIngs] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(false);

  // Voice & Read-Aloud states
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceHeard, setVoiceHeard] = useState<string | null>(null);
  const [voiceUnsupported, setVoiceUnsupported] = useState(false);

  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const voiceWantRef = useRef(false);
  const stepIdxRef = useRef(0);
  stepIdxRef.current = stepIdx;

  const speakText = useCallback((text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 0.98;
    window.speechSynthesis.speak(utt);
  }, []);

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  useEffect(() => {
    if (!recipe) return;
    setStepIdx(0);
    setCheckedIngs({});
    setFinished(false);
    setVoiceHeard(null);

    let wakeLock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    nav.wakeLock?.request('screen').then((lock) => {
      wakeLock = lock;
    }).catch(() => {});

    return () => {
      wakeLock?.release().catch(() => {});
      stopSpeaking();
      voiceWantRef.current = false;
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setVoiceActive(false);
    };
  }, [recipe?.id, stopSpeaking]);

  const scaledIngredients = useMemo(() => {
    if (!recipe) return [];
    const scale = servings / recipe.servings;
    return recipe.ingredients.map((ing) => formatScaledIngredient(ing, scale, unitSystem));
  }, [recipe, servings, unitSystem]);

  const rawStep = recipe ? recipe.steps[stepIdx] || '' : '';
  const stepText = convertTempsInText(rawStep, unitSystem);
  const timers = useMemo(() => extractStepTimers(rawStep), [rawStep]);

  // Auto-read step whenever step changes and Read Aloud is active
  useEffect(() => {
    if (!recipe || !autoSpeak || finished) return;
    speakText(`Step ${stepIdx + 1}. ${stepText}`);
  }, [recipe, stepIdx, stepText, autoSpeak, finished, speakText]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!recipe) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        if (stepIdx < recipe.steps.length - 1) setStepIdx((i) => i + 1);
        else setFinished(true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setFinished(false);
        setStepIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [recipe, stepIdx, onClose]);

  // Voice Command Handler
  const toggleVoiceControl = () => {
    if (!recipe) return;
    if (voiceActive) {
      voiceWantRef.current = false;
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setVoiceActive(false);
      setVoiceHeard(null);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setVoiceUnsupported(true);
      setVoiceHeard('Voice recognition is unavailable in this browser — Read Aloud still works!');
      return;
    }

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recRef.current = recognition;
    voiceWantRef.current = true;

    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      if (!last?.isFinal) return;
      const transcript = (last[0]?.transcript || '').toLowerCase().trim();
      if (!transcript) return;
      setVoiceHeard(`Heard: “${transcript}”`);

      if (/\b(next|continue|forward)\b/.test(transcript)) {
        if (stepIdxRef.current < recipe.steps.length - 1) {
          setStepIdx((i) => i + 1);
        } else {
          setFinished(true);
        }
      } else if (/\b(back|previous|before)\b/.test(transcript)) {
        setFinished(false);
        setStepIdx((i) => Math.max(0, i - 1));
      } else if (/\b(repeat|read step|again)\b/.test(transcript)) {
        const cur = convertTempsInText(recipe.steps[stepIdxRef.current] || '', unitSystem);
        speakText(`Step ${stepIdxRef.current + 1}. ${cur}`);
      } else if (/\b(ingredients|shopping|mise)\b/.test(transcript)) {
        setShowIngredients(true);
        const list = scaledIngredients.map((i) => `${i.qtyText} ${i.itemText}`).join('. ');
        speakText(`Ingredients for ${servings} servings: ${list}`);
      } else if (/\b(timer|start timer|set timer)\b/.test(transcript)) {
        const curTimers = extractStepTimers(recipe.steps[stepIdxRef.current] || '');
        if (curTimers[0]) {
          onStartTimer(curTimers[0].label, curTimers[0].seconds, recipe.title);
          speakText(`Started ${curTimers[0].label} timer.`);
        } else {
          speakText('No timer duration found in this step.');
        }
      } else if (/\b(stop|quiet|mute)\b/.test(transcript)) {
        stopSpeaking();
      }
    };

    recognition.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        voiceWantRef.current = false;
        setVoiceActive(false);
        setVoiceHeard('Microphone permission blocked by browser.');
      }
    };

    recognition.onend = () => {
      if (voiceWantRef.current) {
        try {
          recognition.start();
        } catch {
          setVoiceActive(false);
        }
      }
    };

    try {
      recognition.start();
      setVoiceActive(true);
      setAutoSpeak(true);
      setVoiceHeard('Listening… Try saying “Next step”, “Repeat”, “Ingredients”, or “Start timer”');
    } catch {
      setVoiceActive(false);
    }
  };

  if (!recipe) return null;

  const progress = ((stepIdx + 1) / recipe.steps.length) * 100;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#16110f] text-[#f5efe8]">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-bold text-white">
            Cook Mode
          </span>
          <h2 className="font-display truncate text-xl sm:text-2xl font-bold">
            {recipe.flag} {recipe.title}
          </h2>
          <span className="hidden xl:inline text-sm text-white/50">
            · Scaled for {servings} {servings === 1 ? 'person' : 'people'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Voice Commands Toggle */}
          <button
            onClick={toggleVoiceControl}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              voiceActive
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.25)]'
                : 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10'
            }`}
            title="Hands-free voice commands: Next step, Back, Repeat, Ingredients, Start timer"
          >
            {voiceActive ? (
              <Mic className="h-4 w-4 animate-pulse text-emerald-400" />
            ) : (
              <MicOff className="h-4 w-4" />
            )}
            {voiceActive ? 'Listening…' : 'Voice Control'}
          </button>

          {/* Read Aloud Toggle */}
          <button
            onClick={() => {
              const next = !autoSpeak;
              setAutoSpeak(next);
              if (next && !finished) speakText(`Step ${stepIdx + 1}. ${stepText}`);
              else stopSpeaking();
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              autoSpeak
                ? 'border-[var(--saffron)] bg-[var(--saffron)]/20 text-[var(--saffron)]'
                : 'border-white/15 bg-white/5 text-white/85 hover:bg-white/10'
            }`}
          >
            {autoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {autoSpeak ? 'Read Aloud On' : 'Read Aloud'}
          </button>

          <button
            onClick={() => setShowIngredients((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              showIngredients
                ? 'border-white/30 bg-white/15 text-white'
                : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
            }`}
          >
            <ListChecks className="h-4 w-4" />
            Ingredients
          </button>

          <button
            onClick={onClose}
            className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition cursor-pointer"
            aria-label="Exit Cook Mode"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Live Voice Status Banner */}
      {(voiceHeard || voiceActive) && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-950/50 border-b border-emerald-500/20 px-6 py-2 text-xs text-emerald-200">
          <span>{voiceHeard || 'Voice commands active'}</span>
          {!voiceUnsupported && (
            <span className="text-emerald-300/75 font-mono-num">
              Say: “Next” · “Back” · “Repeat” · “Ingredients” · “Start timer”
            </span>
          )}
        </div>
      )}

      {/* Progress Bar */}
      <div className="h-1.5 w-full bg-white/10">
        <div
          className="h-full bg-gradient-to-r from-[var(--accent)] to-[var(--saffron)] transition-all duration-300"
          style={{ width: `${finished ? 100 : progress}%` }}
        />
      </div>

      {/* Main Content Split */}
      <div className="flex flex-1 overflow-hidden">
        {/* Step Canvas */}
        <div className="flex flex-1 flex-col items-center justify-center p-8 sm:p-14 text-center">
          {finished ? (
            <div className="animate-scale-in max-w-xl space-y-6">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--sage)] text-white shadow-xl">
                <Sparkles className="h-10 w-10" />
              </div>
              <h3 className="font-display text-4xl sm:text-5xl font-bold">
                Bon Appétit!
              </h3>
              <p className="text-lg text-white/70">
                You completed all {recipe.steps.length} steps of <strong>{recipe.title}</strong>. Logging it stamps <strong>{recipe.country}</strong> in your 3D Culinary Passport!
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  onClick={() => {
                    onMarkCooked(recipe.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[var(--accent)] px-6 py-3.5 text-base font-bold text-white hover:bg-[var(--accent-hover)] transition cursor-pointer"
                >
                  <Check className="h-5 w-5" />
                  Stamp Passport & Exit
                </button>
                <button
                  onClick={() => {
                    setFinished(false);
                    setStepIdx(0);
                  }}
                  className="rounded-2xl border border-white/20 px-6 py-3.5 text-base font-semibold text-white/85 hover:bg-white/10 transition cursor-pointer"
                >
                  Review Steps
                </button>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl space-y-8">
              <div className="flex items-center justify-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 font-mono-num text-sm font-bold text-[var(--saffron)]">
                  STEP {stepIdx + 1} OF {recipe.steps.length}
                </span>
                <button
                  onClick={() => speakText(`Step ${stepIdx + 1}. ${stepText}`)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/15 transition cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Speak Step
                </button>
              </div>

              <p className="font-display text-3xl sm:text-4xl lg:text-5xl font-medium leading-[1.32] tracking-tight text-[#fffaf2]">
                {stepText}
              </p>

              {timers.length > 0 && (
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  {timers.map((tm) => (
                    <button
                      key={tm.seconds}
                      onClick={() => onStartTimer(tm.label, tm.seconds, recipe.title)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-white shadow-lg hover:bg-[var(--accent-hover)] transition cursor-pointer"
                    >
                      <Timer className="h-4 w-4" />
                      Start {tm.label} Kitchen Timer
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Collapsible Ingredient Side Panel */}
        {showIngredients && (
          <aside className="hidden lg:flex w-80 xl:w-96 flex-col border-l border-white/10 bg-[#1e1815] p-6 overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-white">Mise en Place</h3>
              <button
                onClick={() => {
                  const list = scaledIngredients.map((i) => `${i.qtyText} ${i.itemText}`).join('. ');
                  speakText(`Ingredients for ${servings} servings: ${list}`);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white/80 hover:bg-white/20 transition cursor-pointer"
              >
                <Volume2 className="h-3 w-3" /> Read
              </button>
            </div>
            <p className="mt-1 text-xs text-white/50">Tap as you add each ingredient</p>
            <ul className="mt-4 space-y-2">
              {scaledIngredients.map((ing, idx) => {
                const checked = Boolean(checkedIngs[idx]);
                return (
                  <li key={idx}>
                    <button
                      onClick={() => setCheckedIngs((p) => ({ ...p, [idx]: !p[idx] }))}
                      className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition cursor-pointer ${
                        checked ? 'bg-white/5 opacity-40 line-through' : 'bg-white/[0.03] hover:bg-white/10'
                      }`}
                    >
                      <span className="font-mono-num shrink-0 font-bold text-[var(--saffron)] min-w-[72px]">
                        {ing.qtyText}
                      </span>
                      <span className="text-white/90">{ing.itemText}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        )}
      </div>

      {/* Bottom Step Controls */}
      <div className="flex items-center justify-between gap-4 border-t border-white/10 bg-[#1c1613] px-6 py-4">
        <button
          onClick={() => {
            setFinished(false);
            setStepIdx((i) => Math.max(0, i - 1));
          }}
          disabled={stepIdx === 0 && !finished}
          className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-white disabled:opacity-30 hover:bg-white/10 transition cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
          Previous
        </button>

        <div className="hidden sm:flex items-center gap-2">
          {recipe.steps.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                setFinished(false);
                setStepIdx(i);
              }}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                i === stepIdx && !finished
                  ? 'w-8 bg-[var(--saffron)]'
                  : i < stepIdx || finished
                    ? 'w-2.5 bg-[var(--sage)]'
                    : 'w-2.5 bg-white/25 hover:bg-white/45'
              }`}
              aria-label={`Go to step ${i + 1}`}
            />
          ))}
        </div>

        <button
          onClick={() => {
            if (stepIdx < recipe.steps.length - 1) setStepIdx((i) => i + 1);
            else setFinished(true);
          }}
          className="inline-flex items-center gap-2 rounded-2xl bg-[var(--saffron)] px-6 py-3 text-sm font-extrabold text-[#1c1613] hover:brightness-110 transition cursor-pointer"
        >
          {stepIdx === recipe.steps.length - 1 ? 'Finish Dish' : 'Next Step'}
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};
