import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, Plus, Smartphone, Store, Trash2, X } from 'lucide-react';
import {
  getAllStores,
  type GroceryStoreApp,
  type StoreConfig,
} from '../utils/groceryStores';

interface Props {
  open: boolean;
  onClose: () => void;
  config: StoreConfig;
  onChange: (next: StoreConfig) => void;
  onToast: (msg: string) => void;
}

export const StoreConfigModal: React.FC<Props> = ({
  open,
  onClose,
  config,
  onChange,
  onToast,
}) => {
  const [regionFilter, setRegionFilter] = useState<'All' | 'Canada' | 'US' | 'Device'>('All');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const allStores = getAllStores(config);
  const filteredStores = allStores.filter((s) => {
    if (regionFilter === 'All') return true;
    if (regionFilter === 'Canada') return s.region === 'Canada' || s.region === 'North America' || s.region === 'Custom';
    if (regionFilter === 'US') return s.region === 'US' || s.region === 'North America' || s.region === 'Custom';
    return s.region === 'Device' || s.region === 'Custom';
  });

  const handleSelect = (store: GroceryStoreApp) => {
    onChange({ ...config, selectedStoreId: store.id });
    onToast(`Default grocery app set to ${store.name}`);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim();
    const rawUrl = customUrl.trim();
    if (!name || !rawUrl) return;
    const hasQuery = rawUrl.includes('{query}');
    const searchUrlTemplate = hasQuery
      ? rawUrl
      : rawUrl.includes('?')
        ? `${rawUrl}&q={query}`
        : `${rawUrl.replace(/\/$/, '')}/search?q={query}`;

    const newStore: GroceryStoreApp = {
      id: `custom-${Date.now().toString(36)}`,
      name,
      shortName: name.slice(0, 14),
      region: 'Custom',
      icon: '⚡',
      accent: '#c43d22',
      description: `Custom store/app link (${searchUrlTemplate})`,
      searchUrlTemplate,
      homeUrl: rawUrl.replace(/\{query\}/g, ''),
      isCustom: true,
    };

    onChange({
      ...config,
      customStores: [...(config.customStores || []), newStore],
      selectedStoreId: newStore.id,
    });
    setCustomName('');
    setCustomUrl('');
    setShowCustomForm(false);
    onToast(`Added & selected custom app "${name}"`);
  };

  const handleDeleteCustom = (id: string) => {
    const nextCustom = (config.customStores || []).filter((c) => c.id !== id);
    const nextSelected = config.selectedStoreId === id ? 'instacart' : config.selectedStoreId;
    onChange({ ...config, customStores: nextCustom, selectedStoreId: nextSelected });
    onToast('Removed custom store');
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Grocery Store & App Settings"
    >
      <div
        className="animate-fade-in fixed inset-0 bg-black/60 backdrop-blur-[3px]"
        onClick={onClose}
      />

      <div className="animate-scale-in relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--ink)] shadow-[var(--shadow-lg)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-tight">
                Grocery Store & App Config
              </h2>
              <p className="text-xs text-[var(--mute)]">
                Choose Walmart, Instacart, Superstore, or any app on your phone or laptop
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-[var(--bg-soft)] p-2 hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
            aria-label="Close store settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Region Filter & Auto-Copy Setting */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--bg-soft)]/50 px-6 py-3">
          <div className="flex items-center gap-1.5">
            {(['All', 'Canada', 'US', 'Device'] as const).map((reg) => (
              <button
                key={reg}
                onClick={() => setRegionFilter(reg)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  regionFilter === reg
                    ? 'bg-[var(--ink)] text-[var(--bg-elevated)]'
                    : 'border border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--ink-soft)] hover:border-[var(--line-strong)]'
                }`}
              >
                {reg === 'Device' ? '📱 Phone / Laptop Apps' : reg}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink-soft)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={config.autoCopyListOnOpen}
              onChange={(e) => onChange({ ...config, autoCopyListOnOpen: e.target.checked })}
              className="h-4 w-4 accent-[var(--accent)] rounded"
            />
            Auto-copy list when opening store
          </label>
        </div>

        {/* Store Grid */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredStores.map((store) => {
              const active = config.selectedStoreId === store.id;
              return (
                <div
                  key={store.id}
                  onClick={() => handleSelect(store)}
                  className={`group relative flex items-start gap-3 rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]/60 ring-1 ring-[var(--accent)]'
                      : 'border-[var(--line)] bg-[var(--bg-soft)]/40 hover:border-[var(--line-strong)] hover:bg-[var(--bg-soft)]'
                  }`}
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl text-white shadow-xs"
                    style={{ backgroundColor: store.accent }}
                  >
                    {store.icon}
                  </div>
                  <div className="min-w-0 flex-1 pr-5">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold">{store.name}</span>
                      <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--mute)]">
                        {store.region}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--ink-soft)]">
                      {store.description}
                    </p>
                  </div>

                  {active && (
                    <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  )}

                  {store.isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCustom(store.id);
                      }}
                      className="absolute right-3 bottom-3 rounded-lg p-1 text-[var(--mute)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] transition cursor-pointer"
                      title="Delete custom store"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add Custom Store / Phone or Laptop App */}
          <div className="rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--bg-soft)]/35 p-4">
            {!showCustomForm ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Smartphone className="h-5 w-5 text-[var(--accent)]" />
                  <div>
                    <div className="text-sm font-bold">Have another grocery store or app?</div>
                    <div className="text-xs text-[var(--mute)]">
                      Add any local supermarket URL or custom app deep link (use <code>{'{query}'}</code> for item search)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomForm(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ink)] px-3.5 py-2 text-xs font-bold text-[var(--bg-elevated)] hover:opacity-90 transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Custom Store / App
                </button>
              </div>
            ) : (
              <form onSubmit={handleAddCustom} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                    Add Custom Store or App Deep Link
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCustomForm(false)}
                    className="text-xs font-semibold text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="App / Store Name (e.g. Save-On-Foods, Voila)"
                    className="h-10 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 text-xs focus:border-[var(--accent)] focus:outline-none"
                  />
                  <input
                    required
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    placeholder="URL e.g. https://voila.ca/products/search?q={query}"
                    className="h-10 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 text-xs focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--mute)]">
                    Tip: works with web URLs & mobile deep links (e.g. <code>anylist://</code> or store search URLs)
                  </span>
                  <button
                    type="submit"
                    className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)] transition cursor-pointer"
                  >
                    Save & Select
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="rounded-2xl bg-[var(--saffron-soft)]/70 border border-[var(--saffron)]/35 px-4 py-3 text-xs text-[var(--ink-soft)] flex items-start gap-2.5">
            <ExternalLink className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
            <span>
              <strong>How it works on Phone & Laptop:</strong> Links for Walmart, Instacart, Superstore, Target & Amazon automatically hand off to the native app if installed on iOS/Android, or open in a browser tab on your laptop. Choose <strong>Phone / Laptop App Picker</strong> anytime to send your list directly to Reminders, Notes, Google Keep, WhatsApp, or AnyList.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[var(--line)] px-6 py-3.5">
          <button
            onClick={onClose}
            className="rounded-xl bg-[var(--ink)] px-5 py-2.5 text-xs font-bold text-[var(--bg-elevated)] hover:opacity-90 transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
