import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Layers,
  Settings2,
  SkipForward,
  Smartphone,
  X,
  Zap,
} from 'lucide-react';
import {
  buildPortionAwareQuery,
  buildStoreItemUrl,
  estimateStorePackHint,
  getActiveStore,
  getAllStores,
  shareToDeviceApp,
  type StoreConfig,
} from '../utils/groceryStores';

export interface RapidCartItem {
  key: string;
  name: string;
  qtyText: string;
  aisle?: string;
  checked: boolean;
}

interface Props {
  open: boolean;
  title: string;
  items: RapidCartItem[];
  onToggleItem: (key: string) => void;
  storeConfig: StoreConfig;
  onChangeStoreConfig: (next: StoreConfig) => void;
  onOpenStoreConfig: () => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const QUICK_STORE_IDS = ['walmart-ca', 'superstore', 'instacart', 'costco-instacart', 'walmart-us', 'nofrills'];

export const RapidCartModal: React.FC<Props> = ({
  open,
  title,
  items,
  onToggleItem,
  storeConfig,
  onChangeStoreConfig,
  onOpenStoreConfig,
  onClose,
  onToast,
}) => {
  const [includePortion, setIncludePortion] = useState(true);
  const [skippedKeys, setSkippedKeys] = useState<string[]>([]);
  const [popupBlockedHint, setPopupBlockedHint] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSkippedKeys([]);
    setPopupBlockedHint(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const allStores = getAllStores(storeConfig);
  const activeStore = getActiveStore(storeConfig);
  const webStore = activeStore.isNativeShare
    ? allStores.find((s) => s.id === 'walmart-ca') || allStores[0]
    : activeStore;

  const remainingItems = useMemo(() => {
    const unpicked = items.filter((i) => !i.checked);
    const nonSkipped = unpicked.filter((i) => !skippedKeys.includes(i.key));
    const skipped = unpicked.filter((i) => skippedKeys.includes(i.key));
    return [...nonSkipped, ...skipped];
  }, [items, skippedKeys]);

  if (!open) return null;

  const totalCount = items.length;
  const doneCount = items.filter((i) => i.checked).length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 100;
  const currentItem = remainingItems[0] || null;
  const batchSize = Math.min(5, remainingItems.length);

  const quickStores = QUICK_STORE_IDS.map((id) => allStores.find((s) => s.id === id)).filter(
    (s): s is NonNullable<typeof s> => Boolean(s)
  );

  const handleOpenCurrentAndAdvance = () => {
    if (!currentItem) return;
    const url = buildStoreItemUrl(webStore, currentItem.name, currentItem.qtyText, includePortion);
    window.open(url, '_blank', 'noopener,noreferrer');
    onToggleItem(currentItem.key);
    onToast(`Opened "${buildPortionAwareQuery(currentItem.name, currentItem.qtyText, includePortion)}" in ${webStore.shortName}`);
  };

  const handleHaveIt = () => {
    if (!currentItem) return;
    onToggleItem(currentItem.key);
  };

  const handleSkip = () => {
    if (!currentItem) return;
    setSkippedKeys((prev) => [...prev.filter((k) => k !== currentItem.key), currentItem.key]);
  };

  const handleOpenBatch = () => {
    const batch = remainingItems.slice(0, batchSize);
    if (batch.length === 0) return;

    let opened = 0;
    let blocked = 0;
    for (const item of batch) {
      const url = buildStoreItemUrl(webStore, item.name, item.qtyText, includePortion);
      const win = window.open(url, '_blank', 'noopener,noreferrer');
      if (win) {
        opened += 1;
        onToggleItem(item.key);
      } else {
        blocked += 1;
      }
    }

    if (blocked > 0) {
      setPopupBlockedHint(true);
      onToast(
        opened > 0
          ? `Opened ${opened} tab(s); allow pop-ups once to open ${batch.length} tabs at a time!`
          : 'Browser blocked extra tabs — allow pop-ups once for batch mode, or tap items 1-by-1.'
      );
    } else {
      setPopupBlockedHint(false);
      onToast(`Opened ${opened} product tabs in ${webStore.shortName} & ticked them off!`);
    }
  };

  const handleCopyRemaining = async () => {
    const text = remainingItems
      .map((i) => `${i.qtyText === 'to taste' ? '' : `${i.qtyText} `}${i.name}`.trim())
      .join('\n');
    if (!text) {
      onToast('All items are already ticked off!');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      onToast(`Copied ${remainingItems.length} remaining items!`);
    } catch {
      onToast('Could not access clipboard.');
    }
  };

  const handleShareRemaining = async () => {
    const text = remainingItems
      .map((i) => `${i.qtyText === 'to taste' ? '' : `${i.qtyText} `}${i.name}`.trim())
      .join('\n');
    const res = await shareToDeviceApp(`${title} — Remaining Groceries`, text);
    onToast(res === 'shared' ? 'Sent remaining items to your device app!' : 'Copied remaining list!');
  };

  const checkoutUrl = webStore.cartUrl || webStore.homeUrl;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Rapid Cart Mode"
    >
      <div
        className="animate-fade-in fixed inset-0 bg-black/65 backdrop-blur-[3px]"
        onClick={onClose}
      />

      <div className="animate-scale-in relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--ink)] shadow-[var(--shadow-lg)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-xs">
              <Zap className="h-5 w-5 fill-current" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold leading-tight truncate">
                Rapid Cart Mode
              </h2>
              <p className="truncate text-xs text-[var(--mute)]">
                {title} · Pre-sized searches for {webStore.name} → Pay
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-[var(--bg-soft)] p-2 hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
            aria-label="Close Rapid Cart Mode"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Store Quick Switcher + Portion Toggle */}
        <div className="border-b border-[var(--line)] bg-[var(--bg-soft)]/55 px-5 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {quickStores.map((s) => {
              const selected = webStore.id === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => onChangeStoreConfig({ ...storeConfig, selectedStoreId: s.id })}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                    selected
                      ? 'bg-[var(--ink)] text-[var(--bg-elevated)] shadow-xs'
                      : 'border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--ink-soft)] hover:border-[var(--accent)]'
                  }`}
                >
                  <span>{s.icon}</span>
                  <span>{s.shortName}</span>
                </button>
              );
            })}
            <button
              onClick={onOpenStoreConfig}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--line-strong)] px-2.5 py-1 text-xs font-bold text-[var(--accent)] hover:bg-[var(--bg-elevated)] transition cursor-pointer"
            >
              <Settings2 className="h-3 w-3" />
              More
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-2 font-semibold text-[var(--ink-soft)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includePortion}
                onChange={(e) => setIncludePortion(e.target.checked)}
                className="h-4 w-4 accent-emerald-700 rounded"
              />
              Include store pack sizes in search (e.g. <code>500g</code>, <code>400ml</code>, <code>1lb</code>)
            </label>
            <span className="font-mono-num font-bold text-[var(--mute)]">
              {doneCount}/{totalCount} added ({pct}%)
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-soft-2)]">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {currentItem ? (
            <div className="rounded-2xl border-2 border-emerald-700/35 bg-emerald-500/[0.06] p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                      Up Next · {remainingItems.length} Left
                    </span>
                    {currentItem.aisle && (
                      <span className="rounded-full bg-[var(--bg-elevated)] border border-[var(--line)] px-2 py-0.5 text-[10px] font-bold text-[var(--mute)]">
                        {currentItem.aisle}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-2xl font-bold leading-snug">
                    {currentItem.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-num rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 font-bold text-[var(--accent)]">
                      Recipe needs: {currentItem.qtyText}
                    </span>
                    <span className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--line)] px-2 py-0.5 font-semibold text-[var(--ink-soft)]">
                      {estimateStorePackHint(currentItem.qtyText)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--line)] px-3 py-2 text-xs text-[var(--mute)] flex items-center justify-between gap-2">
                <span className="truncate">
                  Store search:{' '}
                  <strong className="text-[var(--ink)] font-mono-num">
                    {buildPortionAwareQuery(currentItem.name, currentItem.qtyText, includePortion)}
                  </strong>
                </span>
                <span className="shrink-0 text-[11px] font-bold" style={{ color: webStore.accent }}>
                  {webStore.icon} {webStore.shortName}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  onClick={handleOpenCurrentAndAdvance}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 transition cursor-pointer"
                >
                  <span>{webStore.icon}</span>
                  <span>Open in {webStore.shortName} &amp; Next</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={handleHaveIt}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3.5 py-3 text-xs font-bold text-[var(--ink)] hover:border-emerald-600 hover:text-emerald-700 transition cursor-pointer"
                  title="Already in your kitchen — tick off without opening store"
                >
                  <Check className="h-4 w-4" />
                  Have it
                </button>
                {remainingItems.length > 1 && (
                  <button
                    onClick={handleSkip}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--bg-soft)] px-3 py-3 text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] transition cursor-pointer"
                    title="Move to the end of the queue"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    Skip
                  </button>
                )}
              </div>

              {remainingItems.length > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-700/15 pt-3">
                  <span className="text-[11px] text-[var(--ink-soft)]">
                    Want desktop turbo speed? Open multiple product tabs at once, click <strong>Add</strong> on each, then pay:
                  </span>
                  <button
                    onClick={handleOpenBatch}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ink)] px-3.5 py-2 text-xs font-bold text-[var(--bg-elevated)] hover:opacity-90 transition cursor-pointer"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Open Next {batchSize} Tabs at Once
                  </button>
                </div>
              )}

              {popupBlockedHint && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-500/35 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200">
                  <strong>Tip:</strong> Your browser blocked opening multiple tabs at once. Click the pop-up icon in your address bar to allow pop-ups for this site if you want 5-tab batching, or keep clicking <strong>Open in {webStore.shortName} &amp; Next</strong> 1-by-1 (never blocked).
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-emerald-600/45 bg-emerald-500/10 p-6 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-700 text-white">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h3 className="font-display text-2xl font-bold">All {totalCount} Items Handled!</h3>
              <p className="text-sm text-[var(--ink-soft)]">
                Jump straight into your <strong>{webStore.name}</strong> cart to review quantities and complete payment.
              </p>
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 transition"
              >
                <CreditCard className="h-4 w-4" />
                Open {webStore.shortName} Cart &amp; Pay
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          )}

          {/* Full Queue */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--mute)]">
              <span>Full Shopping Queue ({totalCount})</span>
              <span>Tap any row to open or tick off</span>
            </div>
            <ul className="divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)] overflow-hidden">
              {items.map((item) => {
                const query = buildPortionAwareQuery(item.name, item.qtyText, includePortion);
                const itemUrl = buildStoreItemUrl(webStore, item.name, item.qtyText, includePortion);
                return (
                  <li
                    key={item.key}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 transition ${
                      item.checked ? 'bg-[var(--bg-soft)]/45 opacity-55' : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-soft)]/40'
                    }`}
                  >
                    <button
                      onClick={() => onToggleItem(item.key)}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition cursor-pointer ${
                        item.checked
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-[var(--line-strong)] bg-[var(--bg-elevated)]'
                      }`}
                      aria-label={`Mark ${item.name} as added`}
                    >
                      {item.checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className={`truncate text-sm font-semibold ${item.checked ? 'line-through' : ''}`}>
                        {item.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--mute)]">
                        <span className="font-mono-num font-bold text-[var(--accent)]">{item.qtyText}</span>
                        <span>·</span>
                        <span className="truncate font-mono-num">“{query}”</span>
                      </div>
                    </div>
                    <a
                      href={itemUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (!item.checked) onToggleItem(item.key);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--line-strong)] bg-[var(--bg-soft)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--ink)] hover:border-emerald-600 hover:text-emerald-700 transition"
                    >
                      <span>{item.checked ? 'Re-open' : 'Add'}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[var(--bg-elevated)] px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleCopyRemaining}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3 py-2 text-xs font-bold hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Left ({remainingItems.length})
            </button>
            <button
              onClick={handleShareRemaining}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3 py-2 text-xs font-bold hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
            >
              <Smartphone className="h-3.5 w-3.5" />
              Send to App
            </button>
          </div>

          <a
            href={checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ink)] px-4 py-2 text-xs font-bold text-[var(--bg-elevated)] hover:opacity-90 transition"
          >
            <CreditCard className="h-3.5 w-3.5" />
            Go to {webStore.shortName} Cart &amp; Pay
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
