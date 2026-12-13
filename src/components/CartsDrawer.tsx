import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Minus,
  Plus,
  Printer,
  Settings2,
  Share2,
  ShoppingBasket,
  Smartphone,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { AisleCategory, Recipe, ShoppingCart, UnitSystem } from '../types';
import { buildAggregatedGroceries } from '../utils/culinary';
import {
  buildStoreItemUrl,
  getActiveStore,
  getAllStores,
  shareToDeviceApp,
  type StoreConfig,
} from '../utils/groceryStores';
import { createInstacartCartCheckout, isValidProxyUrl } from '../utils/instacartCheckout';
import { buildShareUrl, createCartSharePayload } from '../utils/share';
import { RapidCartModal, type RapidCartItem } from './RapidCartModal';

interface Props {
  open: boolean;
  onClose: () => void;
  carts: ShoppingCart[];
  activeCartId: string;
  onSelectCart: (id: string) => void;
  onCreateCart: (name: string) => void;
  onDeleteCart: (id: string) => void;
  onEmptyCart: (id: string) => void;
  onUpdateServings: (cartId: string, recipeId: string, delta: number) => void;
  onRemoveRecipe: (cartId: string, recipeId: string) => void;
  onToggleChecked: (cartId: string, itemKey: string) => void;
  onAddCustomItem: (cartId: string, text: string) => void;
  onRemoveCustomItem: (cartId: string, idx: number) => void;
  recipeMap: Map<string, Recipe>;
  unitSystem: UnitSystem;
  onOpenRecipe: (recipe: Recipe) => void;
  storeConfig: StoreConfig;
  onChangeStoreConfig: (next: StoreConfig) => void;
  onOpenStoreConfig: (focusAutoFill?: boolean) => void;
  onToast: (msg: string) => void;
}

const AISLE_ICONS: Record<AisleCategory, string> = {
  Produce: '🥬',
  'Meat & Seafood': '🥩',
  'Dairy & Eggs': '🧈',
  'Bakery & Breads': '🥖',
  'Pantry & Grains': '🌾',
  'Spices, Oils & Sauces': '🧂',
};

export const CartsDrawer: React.FC<Props> = ({
  open,
  onClose,
  carts,
  activeCartId,
  onSelectCart,
  onCreateCart,
  onDeleteCart,
  onEmptyCart,
  onUpdateServings,
  onRemoveRecipe,
  onToggleChecked,
  onAddCustomItem,
  onRemoveCustomItem,
  recipeMap,
  unitSystem,
  onOpenRecipe,
  storeConfig,
  onChangeStoreConfig,
  onOpenStoreConfig,
  onToast,
}) => {
  const [newCartName, setNewCartName] = useState('');
  const [customItem, setCustomItem] = useState('');
  const [groupMode, setGroupMode] = useState<'aisle' | 'flat'>('aisle');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [autoFilling, setAutoFilling] = useState(false);
  const [rapidCartOpen, setRapidCartOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activeCart = carts.find((c) => c.id === activeCartId) || carts[0];

  const groceries = useMemo(() => {
    if (!activeCart) return [];
    return buildAggregatedGroceries(activeCart.items, recipeMap, unitSystem);
  }, [activeCart, recipeMap, unitSystem]);

  const groupedByAisle = useMemo(() => {
    const map = new Map<AisleCategory, typeof groceries>();
    for (const g of groceries) {
      const list = map.get(g.aisle) || [];
      list.push(g);
      map.set(g.aisle, list);
    }
    return Array.from(map.entries());
  }, [groceries]);

  if (!open || !activeCart) return null;

  const customItems = activeCart.customItems || [];
  const totalCheckable = groceries.length + customItems.length;
  const checkedCount =
    groceries.filter((g) => activeCart.checked[g.key]).length +
    customItems.filter((_, idx) => activeCart.checked[`custom:${idx}`]).length;
  const pct = totalCheckable > 0 ? Math.round((checkedCount / totalCheckable) * 100) : 0;

  const buildTextList = () => {
    const lines: string[] = [`# ${activeCart.name}`, ''];
    if (activeCart.items.length > 0) {
      lines.push('Recipes:');
      for (const e of activeCart.items) {
        const r = recipeMap.get(e.recipeId);
        if (r) lines.push(`- ${r.title} (${e.servings} servings)`);
      }
      lines.push('');
    }
    for (const [aisle, items] of groupedByAisle) {
      lines.push(`## ${aisle}`);
      for (const item of items) {
        const mark = activeCart.checked[item.key] ? 'x' : ' ';
        lines.push(`- [${mark}] ${item.qtyText} — ${item.name}`);
      }
      lines.push('');
    }
    if (customItems.length > 0) {
      lines.push('## Extras');
      customItems.forEach((ci, idx) => {
        const mark = activeCart.checked[`custom:${idx}`] ? 'x' : ' ';
        lines.push(`- [${mark}] ${ci}`);
      });
    }
    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildTextList());
      onToast('Grocery checklist copied to clipboard!');
    } catch {
      onToast('Could not access clipboard.');
    }
  };

  const handleShareLink = async () => {
    const url = buildShareUrl(createCartSharePayload(activeCart));
    try {
      await navigator.clipboard.writeText(url);
      onToast(`Share link copied for "${activeCart.name}"!`);
    } catch {
      onToast('Could not copy share link.');
    }
  };

  const activeStore = getActiveStore(storeConfig);
  const allStores = getAllStores(storeConfig);
  const hasAutoFillProxy = isValidProxyUrl(storeConfig.instacartProxyUrl);

  const unpickedGroceries = groceries.filter((g) => !activeCart.checked[g.key]);
  const unpickedCustoms = customItems
    .map((text, idx) => ({ text, key: `custom:${idx}` }))
    .filter((c) => !activeCart.checked[c.key]);
  const unpickedTotal = unpickedGroceries.length + unpickedCustoms.length;

  const handleAutoFillCartCheckout = async () => {
    if (!hasAutoFillProxy) {
      setRapidCartOpen(true);
      return;
    }
    if (unpickedTotal === 0) {
      onToast('All items are already checked off!');
      return;
    }

    setAutoFilling(true);
    const popup = window.open('', '_blank', 'noopener,noreferrer');
    try {
      const firstRecipePhoto = activeCart.items[0]
        ? recipeMap.get(activeCart.items[0].recipeId)?.photo
        : undefined;
      const result = await createInstacartCartCheckout({
        proxyUrl: storeConfig.instacartProxyUrl,
        cartName: activeCart.name,
        groceries: unpickedGroceries,
        customItems: unpickedCustoms.map((c) => c.text),
        heroPhoto: firstRecipePhoto,
      });
      if (popup && !popup.closed) {
        popup.location.href = result.url;
      } else {
        window.open(result.url, '_blank', 'noopener,noreferrer');
      }
      onToast(`Matched all ${unpickedTotal} items! Ready to add to cart & pay.`);
    } catch (err) {
      if (popup && !popup.closed) popup.close();
      onToast(err instanceof Error ? err.message : 'Auto-fill checkout failed.');
    } finally {
      setAutoFilling(false);
    }
  };

  const buildPasteReadyList = () => {
    const lines = [
      ...unpickedGroceries.map((g) => `${g.qtyText === 'to taste' ? '' : `${g.qtyText} `}${g.name}`.trim()),
      ...unpickedCustoms.map((c) => c.text),
    ];
    return lines.join('\n');
  };

  const handleOpenStoreForCart = async () => {
    const pasteList = buildPasteReadyList();
    if (!pasteList) {
      onToast('All items are already checked off!');
      return;
    }

    if (activeStore.isNativeShare) {
      const res = await shareToDeviceApp(`${activeCart.name} — Grocery List`, pasteList);
      onToast(
        res === 'shared'
          ? 'Opened your phone/laptop app picker!'
          : 'Copied grocery list — paste into Reminders, Notes, Keep, or WhatsApp!'
      );
      return;
    }

    if (storeConfig.autoCopyListOnOpen) {
      try {
        await navigator.clipboard.writeText(pasteList);
      } catch {
        // ignore
      }
    }
    const firstItem = unpickedGroceries[0]?.name || unpickedCustoms[0]?.text;
    const url = firstItem ? buildStoreItemUrl(activeStore, firstItem) : activeStore.homeUrl;
    window.open(url, '_blank', 'noopener,noreferrer');
    onToast(
      storeConfig.autoCopyListOnOpen
        ? `Copied ${unpickedGroceries.length + unpickedCustoms.length} items & opened ${activeStore.name}!`
        : `Opened ${activeStore.name}!`
    );
  };

  const handleShopNextItem = () => {
    const nextG = unpickedGroceries[0];
    const nextC = unpickedCustoms[0];
    const targetName = nextG ? nextG.name : nextC ? nextC.text : null;
    const targetQty = nextG ? nextG.qtyText : undefined;
    const targetKey = nextG ? nextG.key : nextC ? nextC.key : null;
    if (!targetName || !targetKey) {
      onToast('Every item in your basket is checked off!');
      return;
    }
    window.open(buildStoreItemUrl(activeStore, targetName, targetQty, true), '_blank', 'noopener,noreferrer');
    onToggleChecked(activeCart.id, targetKey);
    onToast(`Opened "${targetName}" in ${activeStore.shortName} & ticked it off!`);
  };

  const handleSendToDeviceApp = async () => {
    const pasteList = buildPasteReadyList() || buildTextList();
    const res = await shareToDeviceApp(`${activeCart.name} — Grocery List`, pasteList);
    onToast(
      res === 'shared'
        ? 'Shared grocery list to your device app!'
        : 'Copied paste-ready list for your phone/laptop app!'
    );
  };

  const handleDownload = () => {
    const blob = new Blob([buildTextList()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCart.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Downloaded grocery list!');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Carts">
      <div className="animate-fade-in fixed inset-0 bg-black/55 backdrop-blur-[3px]" onClick={onClose} />

      <div className="animate-slide-right relative z-10 flex h-full w-full max-w-[560px] flex-col bg-[var(--bg-elevated)] text-[var(--ink)] shadow-[var(--shadow-lg)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <ShoppingBasket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-tight">Market Basket</h2>
              <p className="text-xs text-[var(--mute)]">Smart aisle-sorted grocery carts</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-[var(--bg-soft)] p-2 text-[var(--ink)] hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
            aria-label="Close carts"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cart tabs & New cart creator */}
        <div className="border-b border-[var(--line)] bg-[var(--bg-soft)]/55 px-5 py-3.5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {carts.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  onSelectCart(c.id);
                  setConfirmDelete(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  c.id === activeCart.id
                    ? 'bg-[var(--ink)] text-[var(--bg-elevated)] shadow-sm'
                    : 'border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--ink-soft)] hover:border-[var(--ink)]'
                }`}
              >
                <span>{c.name}</span>
                <span className="font-mono-num rounded-full bg-[var(--saffron)] px-1.5 py-0.2 text-[10px] text-[#1c1613]">
                  {c.items.length}
                </span>
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCartName.trim()) return;
              onCreateCart(newCartName.trim());
              setNewCartName('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newCartName}
              onChange={(e) => setNewCartName(e.target.value)}
              placeholder="New cart (e.g. Dinner Party, Camping)…"
              className="h-9 flex-1 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 text-xs focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              className="h-9 rounded-xl bg-[var(--ink)] px-3.5 text-xs font-bold text-[var(--bg-elevated)] hover:opacity-90 transition cursor-pointer"
            >
              + Create
            </button>
          </form>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Recipes in cart */}
          {activeCart.items.length === 0 && customItems.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--line-strong)] bg-[var(--bg-soft)]/40 p-10 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-soft)] text-2xl">
                🧺
              </div>
              <h3 className="font-display text-lg font-bold">This basket is empty</h3>
              <p className="mt-1 text-sm text-[var(--mute)]">
                Open any dish, choose how many people you’re cooking for, and add it here—we’ll combine every ingredient by supermarket aisle.
              </p>
            </div>
          ) : (
            <>
              {activeCart.items.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">
                    Dishes in {activeCart.name} ({activeCart.items.length})
                  </h3>
                  <div className="space-y-2">
                    {activeCart.items.map((entry) => {
                      const rec = recipeMap.get(entry.recipeId);
                      if (!rec) return null;
                      return (
                        <div
                          key={entry.recipeId}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/55 px-3.5 py-2.5"
                        >
                          <button
                            onClick={() => {
                              onClose();
                              onOpenRecipe(rec);
                            }}
                            className="min-w-0 flex-1 text-left hover:text-[var(--accent)] transition cursor-pointer"
                          >
                            <div className="truncate text-sm font-bold">
                              {rec.flag} {rec.title}
                            </div>
                            <div className="text-xs text-[var(--mute)]">{rec.country}</div>
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => onUpdateServings(activeCart.id, entry.recipeId, -1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] cursor-pointer"
                              aria-label="Decrease servings"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="font-mono-num w-8 text-center text-xs font-bold">
                              {entry.servings}p
                            </span>
                            <button
                              onClick={() => onUpdateServings(activeCart.id, entry.recipeId, 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] cursor-pointer"
                              aria-label="Increase servings"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => onRemoveRecipe(activeCart.id, entry.recipeId)}
                              className="ml-1 rounded-lg p-1.5 text-[var(--mute)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] transition cursor-pointer"
                              aria-label="Remove recipe"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Progress + View Toggle */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-bold">Shopping List</h3>
                    <p className="font-mono-num text-xs text-[var(--mute)]">
                      {checkedCount} of {totalCheckable} picked up ({pct}%)
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] p-0.5">
                    <button
                      onClick={() => setGroupMode('aisle')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                        groupMode === 'aisle' ? 'bg-[var(--bg-elevated)] text-[var(--ink)] shadow-xs' : 'text-[var(--mute)]'
                      }`}
                    >
                      By Aisle
                    </button>
                    <button
                      onClick={() => setGroupMode('flat')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                        groupMode === 'flat' ? 'bg-[var(--bg-elevated)] text-[var(--ink)] shadow-xs' : 'text-[var(--mute)]'
                      }`}
                    >
                      All Items
                    </button>
                  </div>
                </div>

                {/* Store & Delivery App Checkout Launcher */}
                <div className="rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/70 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-bold text-[var(--mute)]">Order via:</span>
                      <select
                        value={storeConfig.selectedStoreId}
                        onChange={(e) => {
                          if (e.target.value === '__config__') onOpenStoreConfig();
                          else onChangeStoreConfig({ ...storeConfig, selectedStoreId: e.target.value });
                        }}
                        className="h-8 rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-2.5 text-xs font-bold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                        aria-label="Select grocery delivery store or app"
                      >
                        {allStores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.icon} {s.name}
                          </option>
                        ))}
                        <option value="__config__">⚙ Add / Configure stores…</option>
                      </select>
                    </div>
                    <button
                      onClick={() => onOpenStoreConfig(false)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                      Config
                    </button>
                  </div>

                  {/* Primary Rapid Cart / Instacart Auto-Fill CTA */}
                  <button
                    onClick={handleAutoFillCartCheckout}
                    disabled={autoFilling || totalCheckable === 0}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-xs font-bold text-white shadow-xs disabled:opacity-45 hover:bg-emerald-800 transition cursor-pointer"
                  >
                    {autoFilling ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Zap className="h-4 w-4 fill-current" />
                    )}
                    <span>
                      {hasAutoFillProxy
                        ? `Auto-Fill All ${unpickedTotal} Items & Pay (Instacart API)`
                        : unpickedTotal > 0
                          ? `Rapid Cart Mode — Add ${unpickedTotal} Items in ${activeStore.isNativeShare ? 'Store' : activeStore.shortName} → Pay`
                          : `Rapid Cart Mode — Go to ${activeStore.isNativeShare ? 'Store' : activeStore.shortName} Cart & Pay`}
                    </span>
                  </button>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleOpenStoreForCart}
                      disabled={unpickedGroceries.length + unpickedCustoms.length === 0}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-40 hover:bg-[var(--accent-hover)] transition cursor-pointer"
                    >
                      <span>{activeStore.icon}</span>
                      <span>
                        {activeStore.isNativeShare
                          ? `Send to App (${unpickedGroceries.length + unpickedCustoms.length})`
                          : `Shop in ${activeStore.shortName}`}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>

                    {!activeStore.isNativeShare && (
                      <button
                        onClick={handleShopNextItem}
                        disabled={unpickedGroceries.length + unpickedCustoms.length === 0}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold text-[var(--ink)] disabled:opacity-40 hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
                        title={`Open next unpicked item in ${activeStore.name} and tick it off`}
                      >
                        Shop Next ↗
                      </button>
                    )}

                    <button
                      onClick={handleSendToDeviceApp}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--sage)] hover:text-[var(--sage)] transition cursor-pointer"
                      title="Open your phone or laptop app picker (Notes, Reminders, Keep, WhatsApp, AnyList)"
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      App
                    </button>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-soft-2)]">
                  <div
                    className="h-full rounded-full bg-[var(--sage)] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Items */}
                {groupMode === 'aisle' ? (
                  <div className="space-y-4">
                    {groupedByAisle.map(([aisle, items]) => (
                      <div key={aisle} className="rounded-2xl border border-[var(--line)] overflow-hidden">
                        <div className="flex items-center justify-between bg-[var(--bg-soft)] px-4 py-2 text-xs font-bold">
                          <span>
                            {AISLE_ICONS[aisle]} {aisle}
                          </span>
                          <span className="font-mono-num text-[var(--mute)]">{items.length}</span>
                        </div>
                        <ul className="divide-y divide-[var(--line)]">
                          {items.map((item) => {
                            const done = Boolean(activeCart.checked[item.key]);
                            return (
                              <li key={item.key} className="flex items-center pr-2.5 hover:bg-[var(--bg-soft)]/50 transition">
                                <button
                                  onClick={() => onToggleChecked(activeCart.id, item.key)}
                                  className={`flex flex-1 items-center gap-3 px-4 py-2.5 text-left cursor-pointer ${
                                    done ? 'opacity-45' : ''
                                  }`}
                                >
                                  <span
                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                      done
                                        ? 'border-[var(--sage)] bg-[var(--sage)] text-white'
                                        : 'border-[var(--line-strong)]'
                                    }`}
                                  >
                                    {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                                  </span>
                                  <span className="font-mono-num w-24 shrink-0 text-xs font-bold text-[var(--accent)]">
                                    {item.qtyText}
                                  </span>
                                  <span className={`flex-1 text-sm ${done ? 'line-through' : ''}`}>
                                    {item.name}
                                  </span>
                                </button>
                                {!activeStore.isNativeShare && (
                                  <a
                                    href={buildStoreItemUrl(activeStore, item.name, item.qtyText, true)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg p-1.5 text-[var(--mute)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] transition"
                                    title={`Buy "${item.name}" (${item.qtyText}) on ${activeStore.name}`}
                                    aria-label={`Search ${item.name} on ${activeStore.name}`}
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)]">
                    {groceries.map((item) => {
                      const done = Boolean(activeCart.checked[item.key]);
                      return (
                        <li key={item.key}>
                          <button
                            onClick={() => onToggleChecked(activeCart.id, item.key)}
                            className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-[var(--bg-soft)]/50 cursor-pointer ${
                              done ? 'opacity-45' : ''
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                done ? 'border-[var(--sage)] bg-[var(--sage)] text-white' : 'border-[var(--line-strong)]'
                              }`}
                            >
                              {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </span>
                            <span className="font-mono-num w-24 shrink-0 text-xs font-bold text-[var(--accent)]">
                              {item.qtyText}
                            </span>
                            <span className={`flex-1 text-sm ${done ? 'line-through' : ''}`}>{item.name}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {/* Extra custom items */}
                {customItems.length > 0 && (
                  <div className="rounded-2xl border border-[var(--line)] overflow-hidden">
                    <div className="bg-[var(--bg-soft)] px-4 py-2 text-xs font-bold">
                      ✨ Extra Items
                    </div>
                    <ul className="divide-y divide-[var(--line)]">
                      {customItems.map((ci, idx) => {
                        const key = `custom:${idx}`;
                        const done = Boolean(activeCart.checked[key]);
                        return (
                          <li key={idx} className="flex items-center justify-between px-4 py-2.5">
                            <button
                              onClick={() => onToggleChecked(activeCart.id, key)}
                              className={`flex flex-1 items-center gap-3 text-left cursor-pointer ${done ? 'opacity-45 line-through' : ''}`}
                            >
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                  done ? 'border-[var(--sage)] bg-[var(--sage)] text-white' : 'border-[var(--line-strong)]'
                                }`}
                              >
                                {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                              </span>
                              <span className="text-sm">{ci}</span>
                            </button>
                            <button
                              onClick={() => onRemoveCustomItem(activeCart.id, idx)}
                              className="p-1 text-[var(--mute)] hover:text-[var(--accent)] cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Add custom item input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!customItem.trim()) return;
                    onAddCustomItem(activeCart.id, customItem.trim());
                    setCustomItem('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={customItem}
                    onChange={(e) => setCustomItem(e.target.value)}
                    placeholder="Add extra item (e.g. sparkling water, napkins)…"
                    className="h-10 flex-1 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-10 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-4 text-xs font-bold hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              </section>
            </>
          )}
        </div>

        {/* Footer actions */}
        <div className="border-t border-[var(--line)] bg-[var(--bg-elevated)] px-5 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={handleCopy}
                disabled={totalCheckable === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ink)] px-3.5 py-2 text-xs font-bold text-[var(--bg-elevated)] disabled:opacity-40 hover:opacity-90 transition cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
              <button
                onClick={handleShareLink}
                disabled={totalCheckable === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3 py-2 text-xs font-bold disabled:opacity-40 hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
                title="Copy shareable link to send this cart"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
              <button
                onClick={handleDownload}
                disabled={totalCheckable === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3 py-2 text-xs font-bold disabled:opacity-40 hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                .txt
              </button>
              <button
                onClick={() => window.print()}
                disabled={totalCheckable === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3 py-2 text-xs font-bold disabled:opacity-40 hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {totalCheckable > 0 && (
                <button
                  onClick={() => onEmptyCart(activeCart.id)}
                  className="rounded-xl px-3 py-2 text-xs font-bold text-[var(--mute)] hover:bg-[var(--bg-soft)] hover:text-[var(--ink)] transition cursor-pointer"
                >
                  Empty
                </button>
              )}
              {carts.length > 1 && (
                <button
                  onClick={() => {
                    if (!confirmDelete) {
                      setConfirmDelete(true);
                    } else {
                      onDeleteCart(activeCart.id);
                      setConfirmDelete(false);
                    }
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    confirmDelete
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--accent)] hover:bg-[var(--accent-soft)]'
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {confirmDelete ? `Delete "${activeCart.name}"?` : 'Delete cart'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <RapidCartModal
        open={rapidCartOpen}
        title={activeCart.name}
        items={[
          ...groceries.map(
            (g): RapidCartItem => ({
              key: g.key,
              name: g.name,
              qtyText: g.qtyText,
              aisle: g.aisle,
              checked: Boolean(activeCart.checked[g.key]),
            })
          ),
          ...customItems.map(
            (text, idx): RapidCartItem => ({
              key: `custom:${idx}`,
              name: text,
              qtyText: '1 item',
              aisle: 'Extras',
              checked: Boolean(activeCart.checked[`custom:${idx}`]),
            })
          ),
        ]}
        onToggleItem={(key) => onToggleChecked(activeCart.id, key)}
        storeConfig={storeConfig}
        onChangeStoreConfig={onChangeStoreConfig}
        onOpenStoreConfig={() => {
          setRapidCartOpen(false);
          onOpenStoreConfig(false);
        }}
        onClose={() => setRapidCartOpen(false)}
        onToast={onToast}
      />
    </div>
  );
};
