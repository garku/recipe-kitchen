import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  BookPlus,
  CalendarDays,
  ChefHat,
  Clock,
  Compass,
  Dices,
  Download,
  Dumbbell,
  Film,
  Flame,
  Globe2,
  Heart,
  Moon,
  Plus,
  Refrigerator,
  Search,
  ShoppingBasket,
  SlidersHorizontal,
  Sparkles,
  Store,
  Sun,
  UtensilsCrossed,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  ActiveTimer,
  DietaryTag,
  MealPlanSlot,
  Recipe,
  RegionName,
  ShoppingCart,
  UnitSystem,
} from './types';
import { FEATURED_PHOTOS, RECIPES as BASE_RECIPES, REGIONS } from './data/recipes';
import { HIGH_PROTEIN_PLAN, KETO_PLAN, type DietPlanId } from './data/dietPlans';
import { formatTime } from './utils/culinary';
import { estimateRecipeNutrition } from './utils/culinaryIntel';
import { DishIllustration } from './components/DishIllustration';
import { DietHub, type DietHubTab } from './components/DietHub';
import { RecipeDrawer } from './components/RecipeDrawer';
import { CookModeModal } from './components/CookModeModal';
import { CartsDrawer } from './components/CartsDrawer';
import { WorldAtlas } from './components/WorldAtlas';
import { PantryMatcher } from './components/PantryMatcher';
import { MealPlanner } from './components/MealPlanner';
import { AddRecipeModal } from './components/AddRecipeModal';
import { FloatingTimers } from './components/FloatingTimers';
import { CommandPalette } from './components/CommandPalette';
import { CookbookPrintModal } from './components/CookbookPrintModal';
import { VideoTrailerModal } from './components/VideoTrailerModal';
import { StoreConfigModal } from './components/StoreConfigModal';
import { InstallAppModal, type BeforeInstallPromptEvent } from './components/InstallAppModal';
import { DEFAULT_STORE_CONFIG, getActiveStore, type StoreConfig } from './utils/groceryStores';
import { syncDocumentSeo } from './utils/seo';
import { parseShareHash } from './utils/share';

type ViewMode = 'explore' | 'diets' | 'atlas' | 'pantry' | 'planner';
type SortKey = 'featured' | 'quickest' | 'fewest' | 'protein' | 'lowcarb' | 'az' | 'country';

function loadLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function playKitchenChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.16 + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.65);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

export default function App() {
  // Persisted user data
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadLS('rk_theme', 'light'));
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(() => loadLS('rk_units', 'metric'));
  const [customRecipes, setCustomRecipes] = useState<Recipe[]>(() => loadLS('rk_custom_recipes', []));
  const [carts, setCarts] = useState<ShoppingCart[]>(() =>
    loadLS('rk_carts', [{ id: 'default', name: 'My groceries', items: [], checked: {}, customItems: [] }])
  );
  const [activeCartId, setActiveCartId] = useState<string>(() => loadLS('rk_active_cart', 'default'));
  const [favorites, setFavorites] = useState<string[]>(() => loadLS('rk_favs', []));
  const [cookedCounts, setCookedCounts] = useState<Record<string, number>>(() => loadLS('rk_cooked', {}));
  const [cookedOrder, setCookedOrder] = useState<string[]>(() => loadLS('rk_cooked_order', []));
  const [notes, setNotes] = useState<Record<string, string>>(() => loadLS('rk_notes', {}));
  const [mealPlan, setMealPlan] = useState<MealPlanSlot[]>(() => loadLS('rk_meal_plan', []));
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(() => ({
    ...DEFAULT_STORE_CONFIG,
    ...loadLS<Partial<StoreConfig>>('rk_store_config', DEFAULT_STORE_CONFIG),
  }));

  // Navigation & filter state
  const [view, setView] = useState<ViewMode>('explore');
  const [dietHubTab, setDietHubTab] = useState<DietHubTab>('keto');
  const [search, setSearch] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<RegionName | 'All'>('All');
  const [selectedCountry, setSelectedCountry] = useState<string>('All');
  const [selectedTag, setSelectedTag] = useState<DietaryTag | 'Saved' | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [visibleCount, setVisibleCount] = useState(36);

  // Overlays & modals
  const [openRecipe, setOpenRecipe] = useState<Recipe | null>(null);
  const [openRecipeServings, setOpenRecipeServings] = useState<number | undefined>(undefined);
  const [cookMode, setCookMode] = useState<{ recipe: Recipe; servings: number } | null>(null);
  const [cartsOpen, setCartsOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [cookbookOpen, setCookbookOpen] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [storeConfigOpen, setStoreConfigOpen] = useState(false);
  const [storeConfigFocusAutoFill, setStoreConfigFocusAutoFill] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalledApp, setIsInstalledApp] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const openStoreConfigModal = (focusAutoFill = false) => {
    setStoreConfigFocusAutoFill(focusAutoFill);
    setStoreConfigOpen(true);
  };

  // Live timers & toast
  const [timers, setTimers] = useState<ActiveTimer[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const catalogRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  };

  // Persist to localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('rk_theme', JSON.stringify(theme));
  }, [theme]);
  useEffect(() => localStorage.setItem('rk_units', JSON.stringify(unitSystem)), [unitSystem]);
  useEffect(() => localStorage.setItem('rk_custom_recipes', JSON.stringify(customRecipes)), [customRecipes]);
  useEffect(() => localStorage.setItem('rk_carts', JSON.stringify(carts)), [carts]);
  useEffect(() => localStorage.setItem('rk_active_cart', JSON.stringify(activeCartId)), [activeCartId]);
  useEffect(() => localStorage.setItem('rk_favs', JSON.stringify(favorites)), [favorites]);
  useEffect(() => localStorage.setItem('rk_cooked', JSON.stringify(cookedCounts)), [cookedCounts]);
  useEffect(() => localStorage.setItem('rk_cooked_order', JSON.stringify(cookedOrder)), [cookedOrder]);
  useEffect(() => localStorage.setItem('rk_notes', JSON.stringify(notes)), [notes]);
  useEffect(() => localStorage.setItem('rk_meal_plan', JSON.stringify(mealPlan)), [mealPlan]);
  useEffect(() => localStorage.setItem('rk_store_config', JSON.stringify(storeConfig)), [storeConfig]);

  // Global keyboard shortcut for Command Palette (Ctrl+K or /)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        setCmdOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Live timer ticker
  useEffect(() => {
    if (timers.length === 0) return;
    const iv = window.setInterval(() => {
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.done) return t;
          const next = t.remainingSec - 1;
          if (next <= 0) {
            playKitchenChime();
            return { ...t, remainingSec: 0, running: false, done: true };
          }
          return { ...t, remainingSec: next };
        })
      );
    }, 1000);
    return () => window.clearInterval(iv);
  }, [timers.length]);

  const allRecipes = useMemo(() => [...customRecipes, ...BASE_RECIPES], [customRecipes]);
  const recipeMap = useMemo(() => new Map(allRecipes.map((r) => [r.id, r])), [allRecipes]);
  const favSet = useMemo(() => new Set(favorites), [favorites]);

  // Import shared Cart, Meal Plan, or Recipe from URL hash (#rk=...)
  useEffect(() => {
    const handleHash = () => {
      const payload = parseShareHash(window.location.hash);
      if (!payload) return;
      if (payload.type === 'cart') {
        const id = `shared-${Date.now().toString(36)}`;
        const name = payload.name.startsWith('Shared:') ? payload.name : `Shared: ${payload.name}`;
        setCarts((prev) => [
          ...prev,
          { id, name, items: payload.items || [], checked: {}, customItems: payload.customItems || [] },
        ]);
        setActiveCartId(id);
        setCartsOpen(true);
        showToast(`Imported shared cart "${payload.name}"!`);
      } else if (payload.type === 'plan') {
        setMealPlan(payload.slots || []);
        setView('planner');
        showToast(`Loaded shared Weekly Meal Plan (${payload.slots.length} meals)!`);
      } else if (payload.type === 'recipe') {
        const rec = recipeMap.get(payload.recipeId);
        if (rec) {
          setOpenRecipeServings(payload.servings);
          setOpenRecipe(rec);
          showToast(`Opened shared recipe: ${rec.title}`);
        }
      }
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [recipeMap]);

  // Support clean SEO & PWA shortcut deep-links (?recipe=<slug>, ?q=<search>, ?view=keto|protein|atlas|fridge|planner)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const recipeSlug = params.get('recipe');
    const q = params.get('q');
    const viewParam = params.get('view');
    if (viewParam === 'keto' || viewParam === 'protein' || viewParam === 'compare') {
      setDietHubTab(viewParam);
      setView('diets');
    } else if (viewParam === 'atlas') {
      setView('atlas');
    } else if (viewParam === 'fridge' || viewParam === 'pantry') {
      setView('pantry');
    } else if (viewParam === 'planner') {
      setView('planner');
    }
    if (q) {
      setSearch(q);
      setView('explore');
    }
    if (recipeSlug) {
      const match = recipeMap.get(recipeSlug);
      if (match) {
        setOpenRecipe(match);
      }
    }
  }, [recipeMap]);

  // PWA install prompt & Offline Kitchen Mode listeners
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalledApp(true);
      setDeferredInstallPrompt(null);
      setInstallModalOpen(false);
      showToast('Recipe Kitchen installed! Launch anytime from your home screen.');
    };
    const onOffline = () => {
      setIsOffline(true);
      showToast('Offline Kitchen Mode active — recipes, timers & carts still work!');
    };
    const onOnline = () => {
      setIsOffline(false);
      showToast('Back online!');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const handleTriggerPwaInstall = async () => {
    if (!deferredInstallPrompt) {
      setInstallModalOpen(true);
      return;
    }
    try {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalledApp(true);
        setInstallModalOpen(false);
      }
      setDeferredInstallPrompt(null);
    } catch {
      setInstallModalOpen(true);
    }
  };

  // Sync dynamic page title, meta description, JSON-LD, and ?recipe= URL
  useEffect(() => {
    syncDocumentSeo(openRecipe);
    try {
      const url = new URL(window.location.href);
      if (openRecipe && !openRecipe.isCustom) {
        if (url.searchParams.get('recipe') !== openRecipe.id) {
          url.searchParams.set('recipe', openRecipe.id);
          window.history.replaceState(null, '', url.pathname + url.search + url.hash);
        }
      } else if (url.searchParams.has('recipe')) {
        url.searchParams.delete('recipe');
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // ignore history errors
    }
  }, [openRecipe]);

  const allCountries = useMemo(
    () => Array.from(new Set(allRecipes.map((r) => r.country))).sort((a, b) => a.localeCompare(b)),
    [allRecipes]
  );

  const regionCountries = useMemo(() => {
    const base = selectedRegion === 'All' ? allRecipes : allRecipes.filter((r) => r.region === selectedRegion);
    return Array.from(new Set(base.map((r) => r.country))).sort((a, b) => a.localeCompare(b));
  }, [allRecipes, selectedRegion]);

  // Reset country if it's no longer in selected region
  useEffect(() => {
    if (selectedCountry !== 'All' && !regionCountries.includes(selectedCountry)) {
      setSelectedCountry('All');
    }
  }, [regionCountries, selectedCountry]);

  // Reset pagination whenever filters/search/sort change
  useEffect(() => {
    setVisibleCount(36);
  }, [search, selectedRegion, selectedCountry, selectedTag, sortBy]);

  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allRecipes.length };
    for (const r of allRecipes) {
      counts[r.region] = (counts[r.region] || 0) + 1;
    }
    return counts;
  }, [allRecipes]);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allRecipes.filter((r) => {
      if (selectedRegion !== 'All' && r.region !== selectedRegion) return false;
      if (selectedCountry !== 'All' && r.country !== selectedCountry) return false;
      if (selectedTag === 'Saved' && !favSet.has(r.id)) return false;
      if (selectedTag && selectedTag !== 'Saved' && !r.dietary.includes(selectedTag)) return false;
      if (q) {
        const match =
          r.title.toLowerCase().includes(q) ||
          r.country.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q) ||
          r.summary.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.item.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'quickest') sorted.sort((a, b) => a.timeMin - b.timeMin);
    else if (sortBy === 'fewest') sorted.sort((a, b) => a.ingredients.length - b.ingredients.length);
    else if (sortBy === 'protein') {
      sorted.sort((a, b) => estimateRecipeNutrition(b).proteinG - estimateRecipeNutrition(a).proteinG);
    } else if (sortBy === 'lowcarb') {
      sorted.sort((a, b) => estimateRecipeNutrition(a).netCarbsG - estimateRecipeNutrition(b).netCarbsG);
    } else if (sortBy === 'az') sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === 'country') sorted.sort((a, b) => a.country.localeCompare(b.country) || a.title.localeCompare(b.title));
    else {
      // Featured: custom recipes + editorial spotlight icons first, then original curated order
      sorted.sort((a, b) => {
        const scoreA = (a.isCustom ? 2 : 0) + (FEATURED_PHOTOS[a.title] ? 1 : 0);
        const scoreB = (b.isCustom ? 2 : 0) + (FEATURED_PHOTOS[b.title] ? 1 : 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return a.i - b.i;
      });
    }
    return sorted;
  }, [allRecipes, selectedRegion, selectedCountry, selectedTag, search, sortBy, favSet]);

  const photographedIcons = useMemo(
    () => allRecipes.filter((r) => Boolean(FEATURED_PHOTOS[r.title])),
    [allRecipes]
  );

  const ketoCount = useMemo(
    () => allRecipes.filter((r) => r.dietary.includes('Keto')).length,
    [allRecipes]
  );

  const highProteinCount = useMemo(
    () => allRecipes.filter((r) => r.dietary.includes('High-Protein')).length,
    [allRecipes]
  );

  // Cart operations
  const totalCartDishes = useMemo(
    () => carts.reduce((sum, c) => sum + c.items.length, 0),
    [carts]
  );

  const addToCart = (recipeId: string, servings: number, cartId?: string, newCartName?: string) => {
    const rec = recipeMap.get(recipeId);
    if (!rec) return;

    if (cartId === '__new__' && newCartName) {
      const id = `cart-${Date.now().toString(36)}`;
      const newCart: ShoppingCart = {
        id,
        name: newCartName,
        items: [{ recipeId, servings }],
        checked: {},
        customItems: [],
      };
      setCarts((prev) => [...prev, newCart]);
      setActiveCartId(id);
      showToast(`Created "${newCartName}" with ${rec.title}`);
      return;
    }

    const targetId = cartId || activeCartId || carts[0]?.id;
    let targetName = 'My groceries';
    setCarts((prev) =>
      prev.map((c) => {
        if (c.id !== targetId) return c;
        targetName = c.name;
        const exists = c.items.find((x) => x.recipeId === recipeId);
        const items = exists
          ? c.items.map((x) => (x.recipeId === recipeId ? { ...x, servings: x.servings + servings } : x))
          : [...c.items, { recipeId, servings }];
        return { ...c, items };
      })
    );
    showToast(`Added ${rec.title} (${servings}p) to ${targetName}`);
  };

  const createCart = (name: string) => {
    const id = `cart-${Date.now().toString(36)}`;
    setCarts((prev) => [...prev, { id, name, items: [], checked: {}, customItems: [] }]);
    setActiveCartId(id);
    showToast(`Created cart "${name}"`);
  };

  const deleteCart = (id: string) => {
    setCarts((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((c) => c.id !== id);
      if (activeCartId === id && next[0]) setActiveCartId(next[0].id);
      return next;
    });
    showToast('Deleted cart');
  };

  const emptyCart = (id: string) => {
    setCarts((prev) => prev.map((c) => (c.id === id ? { ...c, items: [], checked: {}, customItems: [] } : c)));
    showToast('Cart emptied');
  };

  const updateCartServings = (cartId: string, recipeId: string, delta: number) => {
    setCarts((prev) =>
      prev.map((c) => {
        if (c.id !== cartId) return c;
        return {
          ...c,
          items: c.items
            .map((it) => (it.recipeId === recipeId ? { ...it, servings: Math.max(0, Math.min(50, it.servings + delta)) } : it))
            .filter((it) => it.servings > 0),
        };
      })
    );
  };

  const removeCartRecipe = (cartId: string, recipeId: string) => {
    setCarts((prev) =>
      prev.map((c) => (c.id === cartId ? { ...c, items: c.items.filter((x) => x.recipeId !== recipeId) } : c))
    );
  };

  const toggleCartItemChecked = (cartId: string, key: string) => {
    setCarts((prev) =>
      prev.map((c) => (c.id === cartId ? { ...c, checked: { ...c.checked, [key]: !c.checked[key] } } : c))
    );
  };

  const addCustomCartItem = (cartId: string, text: string) => {
    setCarts((prev) =>
      prev.map((c) => (c.id === cartId ? { ...c, customItems: [...(c.customItems || []), text] } : c))
    );
  };

  const removeCustomCartItem = (cartId: string, idx: number) => {
    setCarts((prev) =>
      prev.map((c) =>
        c.id === cartId ? { ...c, customItems: (c.customItems || []).filter((_, i) => i !== idx) } : c
      )
    );
  };

  // Timers
  const startTimer = (label: string, seconds: number, recipeTitle: string) => {
    const id = `tm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
    setTimers((prev) => [
      ...prev,
      { id, label, recipeTitle, totalSec: seconds, remainingSec: seconds, running: true, done: false },
    ]);
    showToast(`Timer started: ${label} (${recipeTitle})`);
  };

  // Favorites & Notes & Cooked
  const toggleFavorite = (recipeId: string) => {
    setFavorites((prev) =>
      prev.includes(recipeId) ? prev.filter((id) => id !== recipeId) : [...prev, recipeId]
    );
  };

  const markCooked = (recipeId: string) => {
    const rec = recipeMap.get(recipeId);
    setCookedCounts((prev) => ({ ...prev, [recipeId]: (prev[recipeId] || 0) + 1 }));
    setCookedOrder((prev) => [...prev, recipeId]);
    if (rec) showToast(`Stamped ${rec.country} in your Culinary Passport (${rec.title})!`);
  };

  const saveNote = (recipeId: string, text: string) => {
    setNotes((prev) => ({ ...prev, [recipeId]: text }));
    showToast('Kitchen note saved');
  };

  // Meal Plan helpers
  const setMealSlot = (slot: MealPlanSlot) => {
    setMealPlan((prev) => [
      ...prev.filter((s) => !(s.day === slot.day && s.meal === slot.meal)),
      slot,
    ]);
  };

  const removeMealSlot = (day: MealPlanSlot['day'], meal: MealPlanSlot['meal']) => {
    setMealPlan((prev) => prev.filter((s) => !(s.day === day && s.meal === meal)));
  };

  const quickAddMealPlan = (recipe: Recipe, servings: number) => {
    const days: MealPlanSlot['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const taken = new Set(mealPlan.map((s) => `${s.day}:${s.meal}`));
    const freeDay = days.find((d) => !taken.has(`${d}:Dinner`)) || days.find((d) => !taken.has(`${d}:Lunch`)) || 'Mon';
    const meal: MealPlanSlot['meal'] = !taken.has(`${freeDay}:Dinner`) ? 'Dinner' : 'Lunch';
    setMealSlot({ day: freeDay, meal, recipeId: recipe.id, servings });
    showToast(`Scheduled ${recipe.title} for ${freeDay} ${meal}`);
  };

  const autoFillWeek = () => {
    const days: MealPlanSlot['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dinnerMains = allRecipes.filter(
      (r) => r.archetype !== 'dessert' && r.archetype !== 'dip' && !/pancake|waffle|cookie|tart|pavlova/i.test(r.title)
    );
    const shuffled = [...dinnerMains].sort(() => Math.random() - 0.5);
    const picked: Recipe[] = [];
    const usedRegions = new Set<string>();
    for (const r of shuffled) {
      if (picked.length >= 7) break;
      if (!usedRegions.has(r.region)) {
        usedRegions.add(r.region);
        picked.push(r);
      }
    }
    while (picked.length < 7 && shuffled.length > picked.length) {
      const next = shuffled.find((r) => !picked.includes(r));
      if (!next) break;
      picked.push(next);
    }
    const nextSlots: MealPlanSlot[] = days.map((day, idx) => ({
      day,
      meal: 'Dinner',
      recipeId: picked[idx].id,
      servings: picked[idx].servings,
    }));
    setMealPlan(nextSlots);
    showToast('Curated 7 global dinners from 7 world regions!');
  };

  const loadDietWeekPlan = (planId: DietPlanId) => {
    const plan = planId === 'keto' ? KETO_PLAN : HIGH_PROTEIN_PLAN;
    const nextSlots: MealPlanSlot[] = [];
    for (const dayRow of plan.sevenDayPlan) {
      if (dayRow.lunchRecipeId) {
        const rec = recipeMap.get(dayRow.lunchRecipeId);
        if (rec) {
          nextSlots.push({ day: dayRow.day, meal: 'Lunch', recipeId: rec.id, servings: rec.servings });
        }
      }
      if (dayRow.dinnerRecipeId) {
        const rec = recipeMap.get(dayRow.dinnerRecipeId);
        if (rec) {
          nextSlots.push({ day: dayRow.day, meal: 'Dinner', recipeId: rec.id, servings: rec.servings });
        }
      }
    }
    setMealPlan(nextSlots);
    setView('planner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(
      `Loaded 7-Day ${planId === 'keto' ? 'Keto' : 'High-Protein'} Plan (${nextSlots.length} meals) into Meal Planner!`
    );
  };

  const buildWeeklyCart = () => {
    if (mealPlan.length === 0) return;
    const merged = new Map<string, number>();
    for (const s of mealPlan) {
      merged.set(s.recipeId, (merged.get(s.recipeId) || 0) + s.servings);
    }
    const items = Array.from(merged.entries()).map(([recipeId, servings]) => ({ recipeId, servings }));
    const id = 'weekly-plan-cart';
    setCarts((prev) => {
      const exists = prev.some((c) => c.id === id);
      if (exists) {
        return prev.map((c) => (c.id === id ? { ...c, items, checked: {} } : c));
      }
      return [...prev, { id, name: 'Weekly Meal Plan', items, checked: {}, customItems: [] }];
    });
    setActiveCartId(id);
    setCartsOpen(true);
    showToast(`Built Weekly Meal Plan cart with ${items.length} dishes!`);
  };

  const handleSurpriseMe = () => {
    const pick = allRecipes[Math.floor(Math.random() * allRecipes.length)];
    setOpenRecipe(pick);
  };

  const jumpToExploreCountry = (country: string) => {
    setView('explore');
    setSelectedRegion('All');
    setSelectedCountry(country);
    setSelectedTag(null);
    setTimeout(() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  const jumpToExploreRegion = (region: RegionName | 'All') => {
    setView('explore');
    setSelectedRegion(region);
    setSelectedCountry('All');
    setTimeout(() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  const showHero = view === 'explore' && !search.trim() && selectedRegion === 'All' && selectedCountry === 'All' && !selectedTag;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Editorial Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/88 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6 h-16">
          {/* Brand */}
          <button
            onClick={() => {
              setView('explore');
              setSearch('');
              setSelectedRegion('All');
              setSelectedCountry('All');
              setSelectedTag(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex shrink-0 items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-sm transition-transform group-hover:rotate-[-6deg]">
              <UtensilsCrossed className="h-4.5 w-4.5" />
            </div>
            <div className="whitespace-nowrap">
              <div className="font-display text-lg sm:text-xl font-extrabold leading-none tracking-tight whitespace-nowrap">
                Recipe Kitchen
              </div>
              <div className="hidden lg:block mt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--mute)] whitespace-nowrap">
                World Culinary Atlas
              </div>
            </div>
          </button>

          {/* Center Navigation Pills */}
          <nav className="hidden md:flex shrink-0 items-center gap-0.5 rounded-full border border-[var(--line)] bg-[var(--bg-elevated)] p-1 shadow-xs">
            {(
              [
                ['explore', 'Explore', Compass],
                ['diets', 'Keto & Protein', Dumbbell],
                ['atlas', '3D Globe', Globe2],
                ['pantry', 'Fridge Match', Refrigerator],
                ['planner', 'Meal Plan', CalendarDays],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setView(key)}
                className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 lg:px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  view === key
                    ? 'bg-[var(--ink)] text-[var(--bg-elevated)] shadow-xs'
                    : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
                {key === 'planner' && mealPlan.length > 0 && (
                  <span className="font-mono-num ml-0.5 rounded-full bg-[var(--accent)] px-1.5 text-[10px] text-white">
                    {mealPlan.length}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={() => setCmdOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--mute)] hover:border-[var(--ink)] hover:text-[var(--ink)] transition cursor-pointer"
              title="Quick Search (Ctrl+K or /)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline">Quick jump…</span>
              <kbd className="font-mono-num rounded bg-[var(--bg-soft)] px-1.5 py-0.5 text-[10px] font-bold">
                ⌘K
              </kbd>
            </button>

            <button
              onClick={() => openStoreConfigModal(false)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-bold hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
              title="Configure Grocery Store / App (Walmart, Instacart, Superstore, Phone/Laptop App)"
            >
              <Store className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="hidden xl:inline">{getActiveStore(storeConfig).shortName}</span>
            </button>

            <button
              onClick={() => setCookbookOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-bold hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
              title="Open Printable Mini-Cookbook"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline">Cookbook</span>
            </button>

            <button
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-bold hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
              title="Add your own family recipe"
            >
              <BookPlus className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline">Add Recipe</span>
            </button>

            {!isInstalledApp && (
              <button
                onClick={() => (deferredInstallPrompt ? handleTriggerPwaInstall() : setInstallModalOpen(true))}
                className="flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--accent)] hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition cursor-pointer"
                aria-label="Install Recipe Kitchen App"
                title="Install Recipe Kitchen as a full-screen offline app"
              >
                <Download className="h-4 w-4" />
              </button>
            )}

            <button
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--ink-soft)] hover:text-[var(--ink)] transition cursor-pointer"
              aria-label="Toggle color theme"
              title={`Switch to ${theme === 'light' ? 'Evening Bistro (Dark)' : 'Sunlit Kitchen (Light)'}`}
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              onClick={() => setCartsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[var(--accent-hover)] transition cursor-pointer"
            >
              <ShoppingBasket className="h-4 w-4" />
              <span>Carts</span>
              <span className="font-mono-num flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--saffron)] px-1.5 text-[11px] font-extrabold text-[#1c1613]">
                {totalCartDishes}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-[var(--line)] px-4 py-2">
          {(
            [
              ['explore', 'Explore', Compass],
              ['diets', 'Keto & Protein', Dumbbell],
              ['atlas', 'World Atlas', Globe2],
              ['pantry', 'Fridge Match', Refrigerator],
              ['planner', 'Meal Plan', CalendarDays],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setView(key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                view === key
                  ? 'bg-[var(--ink)] text-[var(--bg-elevated)]'
                  : 'bg-[var(--bg-elevated)] border border-[var(--line)] text-[var(--ink-soft)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
        {/* Offline Kitchen Mode Indicator */}
        {isOffline && (
          <div className="border-t border-amber-500/30 bg-amber-500/15 px-4 py-1.5 text-center text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center justify-center gap-2">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Offline Kitchen Mode — all 504 recipes, step timers, meal plans &amp; grocery lists are available offline.</span>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 sm:px-6 py-6 sm:py-8 space-y-10">
        {view === 'diets' && (
          <DietHub
            activeTab={dietHubTab}
            onChangeTab={setDietHubTab}
            recipes={allRecipes}
            recipeMap={recipeMap}
            onOpenRecipe={(r) => {
              setOpenRecipeServings(undefined);
              setOpenRecipe(r);
            }}
            onAddToCart={(id, srv) => addToCart(id, srv)}
            onLoadDietPlan={loadDietWeekPlan}
          />
        )}

        {view === 'atlas' && (
          <WorldAtlas
            recipes={allRecipes}
            selectedRegion={selectedRegion}
            onSelectRegion={jumpToExploreRegion}
            onSelectCountry={jumpToExploreCountry}
            onOpenRecipe={(r) => {
              setOpenRecipeServings(undefined);
              setOpenRecipe(r);
            }}
            cookedCounts={cookedCounts}
            cookedOrder={cookedOrder}
            onMarkCooked={markCooked}
          />
        )}

        {view === 'pantry' && (
          <PantryMatcher
            recipes={allRecipes}
            onOpenRecipe={setOpenRecipe}
            onAddToCart={(id, srv) => addToCart(id, srv)}
          />
        )}

        {view === 'planner' && (
          <MealPlanner
            recipes={allRecipes}
            recipeMap={recipeMap}
            slots={mealPlan}
            onSetSlot={setMealSlot}
            onRemoveSlot={removeMealSlot}
            onClearPlan={() => {
              setMealPlan([]);
              showToast('Cleared weekly meal plan');
            }}
            onBuildWeeklyCart={buildWeeklyCart}
            onAutoFillWeek={autoFillWeek}
            onOpenRecipe={(r) => {
              setOpenRecipeServings(undefined);
              setOpenRecipe(r);
            }}
            onOpenCookbook={() => setCookbookOpen(true)}
            onToast={showToast}
          />
        )}

        {view === 'explore' && (
          <>
            {/* Editorial Magazine Hero */}
            {showHero && (
              <section className="relative overflow-hidden rounded-[2rem] border border-[var(--line)] bg-[#1c1410] text-white shadow-[var(--shadow-lg)]">
                <img
                  src="images/hero-table.jpg"
                  alt="A sunlit wooden table spread with dishes from around the world"
                  className="absolute inset-0 h-full w-full object-cover opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#160f0c]/92 via-[#160f0c]/72 to-[#160f0c]/30" />

                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 p-7 sm:p-11 lg:p-14 items-center">
                  <div className="lg:col-span-8 space-y-6">
                    <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-bold backdrop-blur-md">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--saffron)]" />
                      <span>{allRecipes.length} Authentic Dishes</span>
                      <span className="opacity-40">·</span>
                      <span>{allCountries.length} Countries</span>
                      <span className="opacity-40">·</span>
                      <span>9 World Regions</span>
                    </div>

                    <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.06] tracking-tight text-[#fffaf3]">
                      Every kitchen in the world,{' '}
                      <span className="italic text-[#f6c453]">on your table tonight.</span>
                    </h1>

                    <p className="max-w-xl text-base sm:text-lg leading-relaxed text-white/80">
                      Pick a dish, scale it to any crowd, cook hands-free with live step timers, or match what’s already in your fridge—then build an aisle-sorted market basket in one click.
                    </p>

                    {/* Hero Live Search */}
                    <div className="flex flex-col sm:flex-row gap-2.5 max-w-2xl">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#6b625e]" />
                        <input
                          type="search"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search recipes, ingredients, or countries (e.g. garlic, Japan, vegan)…"
                          className="h-13 w-full rounded-2xl bg-white pl-12 pr-4 text-sm sm:text-base font-medium text-[#1c1613] shadow-lg placeholder:text-[#82756c] focus:outline-none focus:ring-2 focus:ring-[var(--saffron)]"
                        />
                      </div>
                      <button
                        onClick={handleSurpriseMe}
                        className="inline-flex h-13 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[var(--saffron)] px-5 text-sm font-extrabold text-[#1c1613] shadow-lg hover:brightness-105 transition cursor-pointer"
                      >
                        <Dices className="h-4.5 w-4.5" />
                        Surprise Me
                      </button>
                      <button
                        onClick={() => setTrailerOpen(true)}
                        className="inline-flex h-13 shrink-0 items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/12 px-5 text-sm font-bold text-white backdrop-blur-md hover:bg-white/22 transition cursor-pointer"
                      >
                        <Film className="h-4.5 w-4.5 text-[var(--saffron)]" />
                        Watch Film
                      </button>
                    </div>

                    {/* Quick mood pills */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-white/60">Try:</span>
                      {(
                        [
                          ['🥑 Keto Diet Plan →', () => { setDietHubTab('keto'); setView('diets'); window.scrollTo({ top: 0, behavior: 'smooth' }); }],
                          ['💪 High-Protein Plan →', () => { setDietHubTab('protein'); setView('diets'); window.scrollTo({ top: 0, behavior: 'smooth' }); }],
                          ['Quick ≤25 min', () => { setSelectedTag('Quick'); catalogRef.current?.scrollIntoView({ behavior: 'smooth' }); }],
                          ['Vegan Classics', () => { setSelectedTag('Vegan'); catalogRef.current?.scrollIntoView({ behavior: 'smooth' }); }],
                          ['Match My Fridge →', () => setView('pantry')],
                          ...(!isInstalledApp
                            ? ([['📲 Install App', () => (deferredInstallPrompt ? handleTriggerPwaInstall() : setInstallModalOpen(true))]] as const)
                            : []),
                        ] as const
                      ).map(([label, action]) => (
                        <button
                          key={label}
                          onClick={action}
                          className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-semibold text-white/90 backdrop-blur-md hover:bg-white/20 transition cursor-pointer"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Floating Editorial Spotlight Card */}
                  <div className="hidden lg:block lg:col-span-4">
                    {photographedIcons[0] && (
                      <div
                        onClick={() => setOpenRecipe(photographedIcons[0])}
                        className="group cursor-pointer overflow-hidden rounded-3xl border border-white/20 bg-[#1e1714]/85 backdrop-blur-xl shadow-2xl transition hover:-translate-y-1"
                      >
                        <div className="relative h-48 overflow-hidden">
                          <img
                            src={photographedIcons[0].photo}
                            alt={photographedIcons[0].title}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                          <div className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-[11px] font-bold text-[#f6c453] backdrop-blur-md">
                            Chef’s Spotlight
                          </div>
                        </div>
                        <div className="p-5">
                          <div className="text-xs font-semibold text-white/65">
                            {photographedIcons[0].flag} {photographedIcons[0].country} · {photographedIcons[0].timeMin} min
                          </div>
                          <h3 className="font-display mt-1 text-2xl font-bold text-white group-hover:text-[#f6c453] transition">
                            {photographedIcons[0].title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-white/75">
                            {photographedIcons[0].summary}
                          </p>
                          <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#f6c453]">
                            <ChefHat className="h-3.5 w-3.5" />
                            Open recipe & cook mode →
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Horizontal Editorial Gallery of Photographed Global Icons */}
            {showHero && (
              <section className="space-y-4">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                      World Tasting Table
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold">
                      Iconic Dishes from Across the Globe
                    </h2>
                  </div>
                  <button
                    onClick={() => setView('atlas')}
                    className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    <Globe2 className="h-4 w-4" />
                    Open Interactive 3D Globe →
                  </button>
                </div>

                <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar snap-x">
                  {photographedIcons.map((rec) => (
                    <button
                      key={rec.id}
                      onClick={() => setOpenRecipe(rec)}
                      className="group relative h-52 w-72 shrink-0 snap-start overflow-hidden rounded-3xl border border-[var(--line)] text-left shadow-[var(--shadow-sm)] cursor-pointer"
                    >
                      <img
                        src={rec.photo}
                        alt={rec.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      <div className="absolute left-3 top-3 rounded-full bg-black/50 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-md">
                        {rec.flag} {rec.country}
                      </div>
                      <div className="absolute bottom-3.5 left-4 right-4 text-white">
                        <div className="font-display text-xl font-bold leading-tight group-hover:text-[#f6c453] transition">
                          {rec.title}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-white/80 font-mono-num">
                          <span>{formatTime(rec.timeMin)}</span>
                          <span>·</span>
                          <span>{rec.ingredients.length} ingredients</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Dedicated Keto Diet & High-Protein Diet Spotlight Section */}
            {showHero && (
              <section className="space-y-4">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                      Evidence-Based Nutrition Plans
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold">
                      Keto Diet &amp; High-Protein Diet Sections
                    </h2>
                  </div>
                  <button
                    onClick={() => {
                      setDietHubTab('compare');
                      setView('diets');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Compare Both Plans →
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Keto Diet Card */}
                  <div className="flex flex-col justify-between rounded-3xl border border-emerald-700/30 bg-gradient-to-br from-[#0e2a20] via-[#133a2c] to-[#1b4d3a] p-6 text-white shadow-[var(--shadow-md)] space-y-5">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md">
                          🥑 Ketogenic Diet Plan
                        </span>
                        <span className="font-mono-num rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                          {ketoCount} Keto Dishes
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-bold leading-snug">
                        70–75% Fat · ≤20–30g Net Carbs
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed text-white/80">
                        Complete 7-day Keto meal plan, electrolyte protocol (sodium, potassium &amp; magnesium to prevent keto flu), personal macro calculator, and whole-food low-carb world dishes.
                      </p>
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                        <span className="rounded-lg bg-black/25 px-2.5 py-1">7-Day Plan</span>
                        <span className="rounded-lg bg-black/25 px-2.5 py-1">Electrolyte Targets</span>
                        <span className="rounded-lg bg-black/25 px-2.5 py-1">Eat vs. Avoid Guide</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => {
                          setDietHubTab('keto');
                          setView('diets');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#f6c453] px-4 py-2.5 text-xs font-extrabold text-[#1c1613] hover:brightness-105 transition cursor-pointer"
                      >
                        Explore Keto Diet Section →
                      </button>
                      <button
                        onClick={() => loadDietWeekPlan('keto')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition cursor-pointer"
                      >
                        Load 7-Day Plan
                      </button>
                    </div>
                  </div>

                  {/* High-Protein Diet Card */}
                  <div className="flex flex-col justify-between rounded-3xl border border-[var(--accent)]/35 bg-gradient-to-br from-[#2a1410] via-[#4a1c12] to-[#742514] p-6 text-white shadow-[var(--shadow-md)] space-y-5">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md">
                          💪 High-Protein Diet Plan
                        </span>
                        <span className="font-mono-num rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                          {highProteinCount} High-Protein Dishes
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-bold leading-snug">
                        1.6–2.2 g/kg · 30–45g Protein / Meal
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed text-white/80">
                        Research-backed 7-day 150g+ protein meal plan, 4-meal leucine distribution blueprint for lean muscle &amp; fat loss, personal macro calculator, and macro-scored global recipes.
                      </p>
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                        <span className="rounded-lg bg-black/25 px-2.5 py-1">7-Day 150g+ Plan</span>
                        <span className="rounded-lg bg-black/25 px-2.5 py-1">Macro Calculator</span>
                        <span className="rounded-lg bg-black/25 px-2.5 py-1">Animal + Plant Sources</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => {
                          setDietHubTab('protein');
                          setView('diets');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#f6c453] px-4 py-2.5 text-xs font-extrabold text-[#1c1613] hover:brightness-105 transition cursor-pointer"
                      >
                        Explore High-Protein Section →
                      </button>
                      <button
                        onClick={() => loadDietWeekPlan('protein')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition cursor-pointer"
                      >
                        Load 7-Day Plan
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Catalog Filter Bar + Recipe Grid */}
            <section ref={catalogRef} className="space-y-5 scroll-mt-20">
              {/* Persistent Search + Controls Box */}
              <div className="rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] p-4 sm:p-5 shadow-[var(--shadow-sm)] space-y-4">
                <div className="flex flex-col md:flex-row gap-3">
                  {/* Search input */}
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mute)]" />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter by dish, ingredient (garlic, chickpeas, lamb…), or country…"
                      className="h-11 w-full rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/55 pl-10 pr-9 text-sm focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none"
                    />
                    {search && (
                      <button
                        onClick={() => setSearch('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Country select */}
                  <select
                    value={selectedCountry}
                    onChange={(e) => setSelectedCountry(e.target.value)}
                    className="h-11 rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/55 px-3.5 py-0 leading-normal text-sm font-semibold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none md:w-56"
                    aria-label="Filter by country"
                  >
                    <option value="All">All countries ({regionCountries.length})</option>
                    {regionCountries.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  {/* Sort select */}
                  <div className="relative flex items-center">
                    <SlidersHorizontal className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--mute)]" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortKey)}
                      className="h-11 w-full rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/55 pl-9 pr-3.5 py-0 leading-normal text-sm font-semibold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none md:w-48"
                      aria-label="Sort recipes"
                    >
                      <option value="featured">Featured First</option>
                      <option value="protein">Highest Protein</option>
                      <option value="lowcarb">Lowest Net Carbs</option>
                      <option value="quickest">Quickest First</option>
                      <option value="fewest">Fewest Ingredients</option>
                      <option value="az">A → Z</option>
                      <option value="country">By Country</option>
                    </select>
                  </div>
                </div>

                {/* Region pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => setSelectedRegion('All')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                      selectedRegion === 'All'
                        ? 'bg-[var(--ink)] text-[var(--bg-elevated)] shadow-xs'
                        : 'border border-[var(--line)] bg-[var(--bg-soft)]/60 text-[var(--ink-soft)] hover:border-[var(--line-strong)]'
                    }`}
                  >
                    All regions <span className="opacity-65 ml-0.5">{regionCounts.All}</span>
                  </button>
                  {REGIONS.map((reg) => (
                    <button
                      key={reg}
                      onClick={() => setSelectedRegion(reg)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        selectedRegion === reg
                          ? 'bg-[var(--ink)] text-[var(--bg-elevated)] shadow-xs'
                          : 'border border-[var(--line)] bg-[var(--bg-soft)]/60 text-[var(--ink-soft)] hover:border-[var(--line-strong)]'
                      }`}
                    >
                      {reg} <span className="opacity-65 ml-0.5">{regionCounts[reg] || 0}</span>
                    </button>
                  ))}
                </div>

                {/* Dietary / Quick / Saved Tag Filters */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        ['Keto', `🥑 Keto (${ketoCount})`],
                        ['High-Protein', `💪 High-Protein (${highProteinCount})`],
                        ['Vegan', '🌱 Vegan'],
                        ['Vegetarian', '🥗 Vegetarian'],
                        ['Quick', '⚡ ≤25 min'],
                        ['One-Pot', '🍲 One-Pot'],
                        ['Spicy', '🌶️ Spicy'],
                        ['Seafood', '🐟 Seafood'],
                        ['Saved', `❤️ Saved (${favorites.length})`],
                      ] as const
                    ).map(([tag, label]) => {
                      const active = selectedTag === tag;
                      return (
                        <button
                          key={tag}
                          onClick={() => setSelectedTag(active ? null : tag)}
                          className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                            active
                              ? 'bg-[var(--accent)] text-white shadow-xs'
                              : 'border border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--ink-soft)] hover:border-[var(--accent)]/60'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {(search || selectedRegion !== 'All' || selectedCountry !== 'All' || selectedTag) && (
                    <button
                      onClick={() => {
                        setSearch('');
                        setSelectedRegion('All');
                        setSelectedCountry('All');
                        setSelectedTag(null);
                      }}
                      className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Reset all filters
                    </button>
                  )}
                </div>
              </div>

              {/* Count Bar */}
              <div className="flex items-center justify-between px-1">
                <div className="text-sm font-semibold text-[var(--mute)]">
                  Showing{' '}
                  <span className="font-mono-num font-bold text-[var(--ink)]">{filteredRecipes.length}</span>{' '}
                  {filteredRecipes.length === 1 ? 'recipe' : 'recipes'} across{' '}
                  <span className="font-mono-num font-bold text-[var(--ink)]">
                    {new Set(filteredRecipes.map((r) => r.country)).size}
                  </span>{' '}
                  countries
                </div>
              </div>

              {/* Empty state */}
              {filteredRecipes.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[var(--line-strong)] bg-[var(--bg-elevated)] p-14 text-center">
                  <div className="text-4xl">🍲</div>
                  <h3 className="font-display mt-3 text-2xl font-bold">No recipes match that filter</h3>
                  <p className="mt-1.5 text-sm text-[var(--mute)]">
                    Try searching for an ingredient like “garlic”, “eggs”, or “coconut”, or clear your filters.
                  </p>
                  <button
                    onClick={() => {
                      setSearch('');
                      setSelectedRegion('All');
                      setSelectedCountry('All');
                      setSelectedTag(null);
                    }}
                    className="mt-5 rounded-xl bg-[var(--ink)] px-5 py-2.5 text-xs font-bold text-[var(--bg-elevated)] hover:opacity-90 cursor-pointer"
                  >
                    Show all {allRecipes.length} recipes
                  </button>
                </div>
              ) : (
                /* Responsive Recipe Grid */
                <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {filteredRecipes.slice(0, visibleCount).map((recipe) => {
                    const isFav = favSet.has(recipe.id);
                    const cooked = cookedCounts[recipe.id] || 0;

                    return (
                      <article
                        key={recipe.id}
                        className="recipe-card group relative flex flex-col overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--bg-elevated)] shadow-[var(--shadow-sm)]"
                      >
                        {/* Media Area */}
                        <div
                          onClick={() => setOpenRecipe(recipe)}
                          className="relative h-44 w-full cursor-pointer overflow-hidden"
                        >
                          <DishIllustration recipe={recipe} className="h-full w-full" />

                          {/* Country pill */}
                          <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-md">
                            <span>{recipe.flag}</span>
                            <span>{recipe.country}</span>
                          </div>

                          {/* Quick Save Heart */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(recipe.id);
                            }}
                            className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition cursor-pointer ${
                              isFav
                                ? 'bg-rose-500 text-white shadow-md'
                                : 'bg-black/40 text-white hover:bg-black/65'
                            }`}
                            aria-label={isFav ? 'Remove from favorites' : 'Save recipe'}
                          >
                            <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                          </button>

                          {/* Time badge */}
                          <div className="absolute bottom-2.5 left-3 inline-flex items-center gap-1 rounded-full bg-[var(--bg-elevated)]/92 px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-[var(--ink)] shadow-xs backdrop-blur-md">
                            <Clock className="h-3 w-3 text-[var(--accent)]" />
                            {formatTime(recipe.timeMin)}
                          </div>

                          {/* Custom / Cooked badge */}
                          {recipe.isCustom ? (
                            <div className="absolute bottom-2.5 right-3 rounded-full bg-[var(--saffron)] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1c1613]">
                              My Recipe
                            </div>
                          ) : cooked > 0 ? (
                            <div className="absolute bottom-2.5 right-3 rounded-full bg-[var(--sage)] px-2.5 py-0.5 text-[10px] font-bold text-white">
                              Cooked {cooked}×
                            </div>
                          ) : null}
                        </div>

                        {/* Card Body */}
                        <div className="flex flex-1 flex-col p-4">
                          <button
                            onClick={() => setOpenRecipe(recipe)}
                            className="font-display text-left text-xl font-bold leading-snug tracking-tight text-[var(--ink)] group-hover:text-[var(--accent)] transition cursor-pointer"
                          >
                            {recipe.title}
                          </button>

                          <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--ink-soft)]">
                            {recipe.summary}
                          </p>

                          {/* Dietary & Meta row */}
                          <div className="mt-3 flex flex-wrap items-center gap-1">
                            {recipe.dietary.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md bg-[var(--bg-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--ink-soft)]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>

                          {/* Bottom action strip */}
                          <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3 mt-4">
                            <span className="inline-flex items-center gap-1 font-mono-num text-xs text-[var(--mute)]">
                              <Flame className="h-3.5 w-3.5 text-[var(--saffron)]" />
                              {recipe.ingredients.length} ingredients
                            </span>

                            <button
                              onClick={() => addToCart(recipe.id, recipe.servings)}
                              className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--accent)] hover:text-white transition cursor-pointer"
                              title={`Quick-add ${recipe.title} (${recipe.servings} servings) to cart`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Cart
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {visibleCount < filteredRecipes.length && (
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                    <button
                      onClick={() => setVisibleCount((n) => n + 36)}
                      className="rounded-2xl bg-[var(--ink)] px-6 py-3 text-sm font-bold text-[var(--bg-elevated)] shadow-sm hover:opacity-90 transition cursor-pointer"
                    >
                      Show 36 More ({filteredRecipes.length - visibleCount} remaining)
                    </button>
                    <button
                      onClick={() => setVisibleCount(filteredRecipes.length)}
                      className="rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-bold text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
                    >
                      Show All {filteredRecipes.length} Dishes
                    </button>
                  </div>
                )}
                </>
              )}
            </section>
          </>
        )}
      </main>

      {/* Editorial Footer */}
      <footer className="mt-12 border-t border-[var(--line)] bg-[var(--bg-elevated)]/70">
        <div className="mx-auto flex max-w-[1380px] flex-col sm:flex-row items-center justify-between gap-4 px-6 py-8 text-xs text-[var(--mute)]">
          <div className="flex flex-wrap items-center gap-3 font-semibold text-[var(--ink)]">
            <span className="inline-flex items-center gap-2">
              <UtensilsCrossed className="h-4 w-4 text-[var(--accent)]" />
              <span>Recipe Kitchen · {allRecipes.length} dishes from {allCountries.length} countries</span>
            </span>
            <a
              href="recipes/"
              className="rounded-full border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3 py-1 text-[11px] font-bold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition"
            >
              All {allRecipes.length} Recipe Pages ↗
            </a>
            <a
              href="recipes/keto/"
              className="rounded-full border border-emerald-600/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-700 hover:text-white transition"
            >
              Keto Diet Guide ↗
            </a>
            <a
              href="recipes/high-protein/"
              className="rounded-full border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3 py-1 text-[11px] font-bold text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg-elevated)] transition"
            >
              High-Protein Guide ↗
            </a>
          </div>
          <p className="text-center sm:text-right max-w-xl">
            Recipes are written for this site as home-style versions of each dish; regional and family versions vary, so adjust seasoning to taste.
          </p>
        </div>
      </footer>

      {/* Recipe Detail Slide-Over Sheet */}
      <RecipeDrawer
        recipe={openRecipe}
        initialServings={openRecipeServings}
        onClose={() => {
          setOpenRecipe(null);
          setOpenRecipeServings(undefined);
        }}
        unitSystem={unitSystem}
        onToggleUnit={setUnitSystem}
        carts={carts}
        activeCartId={activeCartId}
        onAddToCart={addToCart}
        isFavorite={openRecipe ? favSet.has(openRecipe.id) : false}
        onToggleFavorite={toggleFavorite}
        cookedCount={openRecipe ? cookedCounts[openRecipe.id] || 0 : 0}
        onMarkCooked={markCooked}
        note={openRecipe ? notes[openRecipe.id] || '' : ''}
        onSaveNote={saveNote}
        onStartTimer={startTimer}
        onOpenCookMode={(rec, srv) => setCookMode({ recipe: rec, servings: srv })}
        onQuickAddMealPlan={quickAddMealPlan}
        storeConfig={storeConfig}
        onChangeStoreConfig={setStoreConfig}
        onOpenStoreConfig={openStoreConfigModal}
        onToast={showToast}
      />

      {/* Grocery Store & App Config Modal */}
      <StoreConfigModal
        open={storeConfigOpen}
        focusAutoFill={storeConfigFocusAutoFill}
        onClose={() => {
          setStoreConfigOpen(false);
          setStoreConfigFocusAutoFill(false);
        }}
        config={storeConfig}
        onChange={setStoreConfig}
        onToast={showToast}
      />

      {/* Printable Mini-Cookbook Modal */}
      <CookbookPrintModal
        open={cookbookOpen}
        onClose={() => setCookbookOpen(false)}
        allRecipes={allRecipes}
        favoriteIds={favorites}
        mealPlan={mealPlan}
        unitSystem={unitSystem}
      />

      {/* Cinema Video Trailer Modal */}
      <VideoTrailerModal open={trailerOpen} onClose={() => setTrailerOpen(false)} />

      {/* Hands-Free Full-Screen Cook Mode */}
      <CookModeModal
        recipe={cookMode?.recipe || null}
        servings={cookMode?.servings || 4}
        unitSystem={unitSystem}
        onClose={() => setCookMode(null)}
        onStartTimer={startTimer}
        onMarkCooked={markCooked}
      />

      {/* Multi-Cart Shopping Basket Drawer */}
      <CartsDrawer
        open={cartsOpen}
        onClose={() => setCartsOpen(false)}
        carts={carts}
        activeCartId={activeCartId}
        onSelectCart={setActiveCartId}
        onCreateCart={createCart}
        onDeleteCart={deleteCart}
        onEmptyCart={emptyCart}
        onUpdateServings={updateCartServings}
        onRemoveRecipe={removeCartRecipe}
        onToggleChecked={toggleCartItemChecked}
        onAddCustomItem={addCustomCartItem}
        onRemoveCustomItem={removeCustomCartItem}
        recipeMap={recipeMap}
        unitSystem={unitSystem}
        onOpenRecipe={setOpenRecipe}
        storeConfig={storeConfig}
        onChangeStoreConfig={setStoreConfig}
        onOpenStoreConfig={openStoreConfigModal}
        onToast={showToast}
      />

      {/* Add Family Recipe Modal */}
      <AddRecipeModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onCreate={(rec) => {
          setCustomRecipes((prev) => [rec, ...prev]);
          setOpenRecipe(rec);
          showToast(`Added "${rec.title}" to Recipe Kitchen!`);
        }}
      />

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        recipes={allRecipes}
        countries={allCountries}
        onOpenRecipe={setOpenRecipe}
        onSelectCountry={jumpToExploreCountry}
      />

      {/* Install PWA App Modal */}
      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        deferredPrompt={deferredInstallPrompt}
        isInstalled={isInstalledApp}
        onTriggerInstall={handleTriggerPwaInstall}
      />

      {/* Floating Live Kitchen Timers */}
      <FloatingTimers
        timers={timers}
        onToggle={(id) =>
          setTimers((prev) => prev.map((t) => (t.id === id ? { ...t, running: !t.running } : t)))
        }
        onReset={(id) =>
          setTimers((prev) =>
            prev.map((t) => (t.id === id ? { ...t, remainingSec: t.totalSec, running: false, done: false } : t))
          )
        }
        onAddMinute={(id) =>
          setTimers((prev) =>
            prev.map((t) =>
              t.id === id
                ? { ...t, remainingSec: t.remainingSec + 60, totalSec: Math.max(t.totalSec, t.remainingSec + 60), done: false, running: true }
                : t
            )
          )
        }
        onRemove={(id) => setTimers((prev) => prev.filter((t) => t.id !== id))}
      />

      {/* Bottom Toast */}
      {toast && (
        <div className="no-print animate-scale-in fixed bottom-6 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-[#1c1613] px-5 py-2.5 text-xs font-bold text-[#faf6f0] shadow-[var(--shadow-lg)] ring-1 ring-white/15">
          {toast}
        </div>
      )}
    </div>
  );
}
