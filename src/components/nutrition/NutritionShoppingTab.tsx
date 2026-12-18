import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  RotateCcw,
  ShoppingBasket,
  Trash2,
} from 'lucide-react';
import {
  AISLE_ORDER,
  computeShoppingLists,
  formatQuantity,
  formatShoppingListAsText,
  getRotationWeekId,
  getRotationWeekPlan,
  getSeasonForWeek,
  getWeekDateRangeLabel,
} from '../../engine/nutritionEngine';
import {
  copyTextToClipboard,
  makeShoppingCheckKey,
} from '../../lib/nutritionStorage';
import type {
  AisleName,
  NutritionPreferencesState,
  ShoppingTripKey,
} from '../../types/nutrition';

interface NutritionShoppingTabProps {
  selectedWeek: number;
  year: number;
  prefs: NutritionPreferencesState;
  onSelectWeek: (weekNum: number) => void;
  onToggleShoppingItem: (checkKey: string) => void;
  onResetShoppingChecks: (weekNum: number, trip: ShoppingTripKey) => void;
  onAddManualItem: (name: string, trip: ShoppingTripKey, aisle: AisleName) => void;
  onToggleManualItem: (id: string) => void;
  onRemoveManualItem: (id: string) => void;
}

const AISLE_ICONS: Record<AisleName, string> = {
  'Carne & Pește': '🥩',
  'Lactate & Ouă': '🥛',
  'Legume & Fructe': '🥦',
  'Cămară & Cereale': '🌾',
  'Condimente & Ceai': '🌿',
  Suplimente: '⚡',
};

export const NutritionShoppingTab: React.FC<NutritionShoppingTabProps> = ({
  selectedWeek,
  year,
  prefs,
  onSelectWeek,
  onToggleShoppingItem,
  onResetShoppingChecks,
  onAddManualItem,
  onToggleManualItem,
  onRemoveManualItem,
}) => {
  const [trip, setTrip] = useState<ShoppingTripKey>('Duminica');
  const [manualName, setManualName] = useState('');
  const [manualAisle, setManualAisle] = useState<AisleName>('Legume & Fructe');
  const [copiedText, setCopiedText] = useState(false);

  const season = useMemo(() => getSeasonForWeek(selectedWeek, year), [selectedWeek, year]);
  const rotationPlan = useMemo(() => getRotationWeekPlan(selectedWeek), [selectedWeek]);
  const allTrips = useMemo(
    () => computeShoppingLists(selectedWeek, prefs, season),
    [selectedWeek, prefs, season]
  );

  const currentTrip = allTrips[trip];
  const tripManualItems = useMemo(
    () => prefs.manualShoppingItems.filter((m) => m.trip === trip),
    [prefs.manualShoppingItems, trip]
  );

  const { checkedCount, totalCount } = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const grp of currentTrip.aisles) {
      for (const item of grp.items) {
        total += 1;
        const k = makeShoppingCheckKey(selectedWeek, trip, item.key);
        if (prefs.shoppingChecked[k]) done += 1;
      }
    }
    for (const m of tripManualItems) {
      total += 1;
      if (m.checked) done += 1;
    }
    return { checkedCount: done, totalCount: total };
  }, [currentTrip, tripManualItems, prefs.shoppingChecked, selectedWeek, trip]);

  const handleCopyText = async () => {
    const txt = formatShoppingListAsText(
      selectedWeek,
      rotationPlan.nume,
      season,
      currentTrip,
      prefs.shoppingChecked,
      tripManualItems,
      (itemKey) => makeShoppingCheckKey(selectedWeek, trip, itemKey)
    );
    const ok = await copyTextToClipboard(txt);
    if (ok) {
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2000);
    }
  };

  const handleSubmitManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) return;
    onAddManualItem(manualName.trim(), trip, manualAisle);
    setManualName('');
  };

  return (
    <div className="space-y-3">
      {/* Week Header */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#D4C4A6] bg-[#EFE7D6] px-3 py-2.5">
        <button
          type="button"
          disabled={selectedWeek <= 1}
          onClick={() => onSelectWeek(Math.max(1, selectedWeek - 1))}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C8B89A] bg-white text-[#2C241E] disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="text-center">
          <div className="text-xs font-extrabold text-[#2C241E]">
            Cumpărături S{selectedWeek}/52 · Ciclul S{getRotationWeekId(selectedWeek)}
          </div>
          <div className="text-[10.5px] font-medium text-[#5C4E42]">
            {getWeekDateRangeLabel(selectedWeek, year)} · Sezon {season.nume} · Lidl & Carrefour
          </div>
        </div>
        <button
          type="button"
          disabled={selectedWeek >= 52}
          onClick={() => onSelectWeek(Math.min(52, selectedWeek + 1))}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C8B89A] bg-white text-[#2C241E] disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* 3 Sub-Tabs: Drum 1 Duminică, Drum 2 Miercuri, Cămară & Congelator */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#E6DAC4] p-1">
        {(
          [
            {
              id: 'Duminica' as const,
              label: 'Drum 1 · Dum',
              sub: 'Lun–Mie',
              count: allTrips.Duminica.totalItemsCount,
            },
            {
              id: 'Miercuri' as const,
              label: 'Drum 2 · Mie',
              sub: 'Joi–Dum',
              count: allTrips.Miercuri.totalItemsCount,
            },
            {
              id: 'Camara' as const,
              label: 'Cămară',
              sub: 'Stoc 2–4 săpt.',
              count: allTrips.Camara.totalItemsCount,
            },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTrip(t.id)}
            className={`rounded-lg px-2 py-2 text-center transition ${
              trip === t.id
                ? 'bg-[#2C241E] text-[#F6ECE0] shadow-xs'
                : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
            }`}
          >
            <div className="text-[11px] font-extrabold leading-tight">{t.label}</div>
            <div
              className={`mt-0.5 text-[9.5px] font-semibold ${
                trip === t.id ? 'text-[#D6C5A9]' : 'text-[#756555]'
              }`}
            >
              {t.sub} ({t.count})
            </div>
          </button>
        ))}
      </div>

      {/* Trip Banner + Action Bar (Copy as Text + Reset Checks) */}
      <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="flex items-center gap-1.5 font-display text-xs font-extrabold text-[#2C241E]">
              <ShoppingBasket className="h-4 w-4 text-[#355E43]" />
              {currentTrip.title}
            </h4>
            <p className="mt-0.5 text-[10.5px] text-[#6B5B4D]">
              {currentTrip.subtitle} · Bifate: <strong>{checkedCount}/{totalCount}</strong>
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyText}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                copiedText
                  ? 'border-[#355E43] bg-[#355E43] text-white'
                  : 'border-[#355E43]/40 bg-[#E5EFE2] text-[#244A31] hover:bg-[#D5E6D1]'
              }`}
            >
              {copiedText ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Copiat ✓
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copiază lista
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onResetShoppingChecks(selectedWeek, trip)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#D4C4A6] bg-[#EFE7D6] px-2.5 py-1.5 text-[11px] font-bold text-[#4E4136] hover:bg-[#E2D4BA]"
              title="Resetează toate bifările din această listă"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Resetează
            </button>
          </div>
        </div>
      </div>

      {/* Grouped by Aisles */}
      <div className="space-y-2.5">
        {currentTrip.aisles.map((grp) => (
          <div
            key={grp.aisle}
            className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3"
          >
            <div className="mb-2 flex items-center justify-between border-b border-[#E6DAC4] pb-1.5">
              <span className="text-xs font-extrabold text-[#355E43]">
                {AISLE_ICONS[grp.aisle]} {grp.aisle}
              </span>
              <span className="text-[10px] font-bold text-[#756555]">
                {grp.items.length} {grp.items.length === 1 ? 'produs' : 'produse'}
              </span>
            </div>

            <div className="space-y-1.5">
              {grp.items.map((item) => {
                const checkKey = makeShoppingCheckKey(selectedWeek, trip, item.key);
                const done = Boolean(prefs.shoppingChecked[checkKey]);

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onToggleShoppingItem(checkKey)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left transition ${
                      done ? 'bg-[#E5EFE2]/70' : 'hover:bg-[#F3EBD9]'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <div
                        className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border ${
                          done
                            ? 'border-[#355E43] bg-[#355E43] text-white'
                            : 'border-[#B6A58A] bg-white'
                        }`}
                      >
                        {done && <Check className="h-3 w-3 stroke-[3]" />}
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-semibold leading-snug ${
                            done ? 'text-[#6B7E6F] line-through' : 'text-[#2C241E]'
                          }`}
                        >
                          {item.name}
                          {item.lockedToSinglePerson && (
                            <span className="ml-1.5 rounded bg-[#E0EEF4] px-1.5 py-0.5 text-[9px] font-bold text-[#1F4B61]">
                              doza ta (1 pers.)
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#7A6B5C]">
                          Zile: {item.sources.join(', ')}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 text-[11.5px] font-extrabold tabular-nums ${
                        done
                          ? 'bg-transparent text-[#6B7E6F] line-through'
                          : 'bg-[#EFE7D6] text-[#2C241E]'
                      }`}
                    >
                      {formatQuantity(item.quantity, item.unit)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Manual Items for This Trip */}
        {tripManualItems.length > 0 && (
          <div className="rounded-2xl border border-[#C69A52]/55 bg-[#FBF6EA] p-3">
            <div className="mb-2 text-xs font-extrabold text-[#6E4D1B]">
              📝 Adăugate manual ({tripManualItems.length})
            </div>
            <div className="space-y-1.5">
              {tripManualItems.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/80 px-2 py-1.5"
                >
                  <button
                    type="button"
                    onClick={() => onToggleManualItem(m.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <div
                      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border ${
                        m.checked
                          ? 'border-[#355E43] bg-[#355E43] text-white'
                          : 'border-[#B6A58A] bg-white'
                      }`}
                    >
                      {m.checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                    <span
                      className={`truncate text-xs font-semibold ${
                        m.checked ? 'text-[#6B7E6F] line-through' : 'text-[#2C241E]'
                      }`}
                    >
                      {m.name}
                    </span>
                    <span className="shrink-0 rounded bg-[#EFE7D6] px-1.5 py-0.5 text-[9.5px] text-[#6B5B4D]">
                      {m.aisle}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveManualItem(m.id)}
                    className="rounded-lg p-1 text-[#9E472D] hover:bg-[#F7E5DD]"
                    aria-label="Șterge produs manual"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add Manual Product Form */}
      <form
        onSubmit={handleSubmitManual}
        className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3"
      >
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C4E42]">
          Adaugă produs manual în „{currentTrip.title.split(':')[0]}”
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={manualName}
            onChange={(e) => setManualName(e.target.value)}
            placeholder="ex. Hârtie de copt, Apă plată, Ceai verde..."
            className="flex-1 rounded-xl border border-[#CFC0A5] bg-white px-3 py-2 text-xs text-[#2C241E]"
          />
          <div className="flex gap-1.5">
            <select
              value={manualAisle}
              onChange={(e) => setManualAisle(e.target.value as AisleName)}
              className="flex-1 rounded-xl border border-[#CFC0A5] bg-white px-2.5 py-2 text-xs font-semibold text-[#2C241E] sm:flex-none"
            >
              {AISLE_ORDER.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#355E43] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#294A34]"
            >
              <Plus className="h-3.5 w-3.5" /> Adaugă
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
