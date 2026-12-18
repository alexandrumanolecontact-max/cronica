import React, { useMemo, useState } from 'react';
import {
  Archive,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Flame,
  Plus,
  RotateCcw,
  ShoppingBasket,
  Trash2,
} from 'lucide-react';
import {
  FRESH_AISLE_ORDER,
  computeCycleShoppingPlan,
  formatQuantity,
  formatCycleShoppingAsText,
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
  CycleId,
  FreshAisleName,
  NutritionPreferencesState,
} from '../../types/nutrition';

interface NutritionShoppingTabProps {
  selectedWeek: number;
  activeCycle: CycleId;
  year: number;
  prefs: NutritionPreferencesState;
  onSelectWeek: (weekNum: number) => void;
  onSelectCycle: (cycle: CycleId) => void;
  onChangeLotServings: (weekNum: number, cycle: CycleId, servings: 1 | 2) => void;
  onToggleShoppingItem: (checkKey: string) => void;
  onResetShoppingChecks: (weekNum: number, cycle: CycleId) => void;
  onAddManualItem: (name: string, cycle: CycleId, aisle: FreshAisleName) => void;
  onToggleManualItem: (id: string) => void;
  onRemoveManualItem: (id: string) => void;
}

const AISLE_ICONS: Record<AisleName, string> = {
  'Carne & Pește': '🥩',
  'Lactate & Ouă': '🥛',
  'Legume & Fructe': '🥦',
  Brutărie: '🥖',
  Congelator: '❄️',
  'Cămară & Cereale': '🌾',
  'Condimente & Ceai': '🌿',
  Suplimente: '⚡',
};

export const NutritionShoppingTab: React.FC<NutritionShoppingTabProps> = ({
  selectedWeek,
  activeCycle,
  year,
  prefs,
  onSelectWeek,
  onSelectCycle,
  onChangeLotServings,
  onToggleShoppingItem,
  onResetShoppingChecks,
  onAddManualItem,
  onToggleManualItem,
  onRemoveManualItem,
}) => {
  const [pantryExpanded, setPantryExpanded] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualAisle, setManualAisle] = useState<FreshAisleName>('Legume & Fructe');
  const [copiedText, setCopiedText] = useState(false);

  const season = useMemo(() => getSeasonForWeek(selectedWeek, year), [selectedWeek, year]);
  const rotationPlan = useMemo(() => getRotationWeekPlan(selectedWeek), [selectedWeek]);

  const planA = useMemo(
    () => computeCycleShoppingPlan(selectedWeek, 'A', prefs, season),
    [selectedWeek, prefs, season]
  );
  const planB = useMemo(
    () => computeCycleShoppingPlan(selectedWeek, 'B', prefs, season),
    [selectedWeek, prefs, season]
  );

  const currentPlan = activeCycle === 'A' ? planA : planB;
  const cycleManualItems = useMemo(
    () => prefs.manualShoppingItems.filter((m) => m.cycle === activeCycle),
    [prefs.manualShoppingItems, activeCycle]
  );

  const { freshDone, freshTotal } = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const grp of currentPlan.freshAisles) {
      for (const item of grp.items) {
        total += 1;
        if (prefs.shoppingChecked[makeShoppingCheckKey(selectedWeek, activeCycle, 'fresh', item.key)]) {
          done += 1;
        }
      }
    }
    for (const m of cycleManualItems) {
      total += 1;
      if (m.checked) done += 1;
    }
    return { freshDone: done, freshTotal: total };
  }, [currentPlan.freshAisles, cycleManualItems, prefs.shoppingChecked, selectedWeek, activeCycle]);

  const handleCopyText = async () => {
    const txt = formatCycleShoppingAsText(
      currentPlan,
      rotationPlan.nume,
      season,
      prefs.shoppingChecked,
      cycleManualItems,
      (section, itemKey) => makeShoppingCheckKey(selectedWeek, activeCycle, section, itemKey),
      true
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
    onAddManualItem(manualName.trim(), activeCycle, manualAisle);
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
          aria-label="Săptămâna anterioară"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="text-center">
          <div className="text-xs font-extrabold text-[#2C241E]">
            Cumpărături S{selectedWeek}/52 · Ciclul S{getRotationWeekId(selectedWeek)}
          </div>
          <div className="text-[10.5px] font-medium text-[#5C4E42]">
            {getWeekDateRangeLabel(selectedWeek, year)} · Sezon {season.nume} · Zero Risipă
          </div>
        </div>
        <button
          type="button"
          disabled={selectedWeek >= 52}
          onClick={() => onSelectWeek(Math.min(52, selectedWeek + 1))}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C8B89A] bg-white text-[#2C241E] disabled:opacity-40"
          aria-label="Săptămâna următoare"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Exact 2 Modes: Duminică (L–Mi) vs Miercuri (J–D) */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#E6DAC4] p-1">
        {(
          [
            {
              cycle: 'A' as const,
              title: 'Duminică (L–Mi)',
              sub: `3 zile · ${planA.freshCount} proaspete`,
            },
            {
              cycle: 'B' as const,
              title: 'Miercuri (J–D)',
              sub: `4 zile · ${planB.freshCount} proaspete`,
            },
          ] as const
        ).map((m) => (
          <button
            key={m.cycle}
            type="button"
            onClick={() => onSelectCycle(m.cycle)}
            className={`rounded-lg px-2.5 py-2 text-center transition ${
              activeCycle === m.cycle
                ? 'bg-[#2C241E] text-[#F6ECE0] shadow-xs'
                : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
            }`}
          >
            <div className="text-xs font-extrabold leading-tight">{m.title}</div>
            <div
              className={`mt-0.5 text-[10px] font-semibold ${
                activeCycle === m.cycle ? 'text-[#D6C5A9]' : 'text-[#756555]'
              }`}
            >
              {m.sub}
            </div>
          </button>
        ))}
      </div>

      {/* Cycle Summary Card + Quick Per-Lot 1/2 pers Toggle + Copy/Reset Actions */}
      <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h4 className="flex items-center gap-1.5 font-display text-xs font-extrabold text-[#2C241E]">
              <ShoppingBasket className="h-4 w-4 shrink-0 text-[#355E43]" />
              {currentPlan.title}
            </h4>
            <p className="mt-0.5 text-[10.5px] leading-snug text-[#5C4E42]">
              {currentPlan.subtitle}
            </p>
            <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#F7E8C9] px-2 py-0.5 text-[10px] font-bold text-[#6E4D1B]">
              <Flame className="h-3 w-3" />
              Lot {activeCycle}: {currentPlan.lotMealTitle}
            </div>
          </div>

          {/* Quick Lot 1 pers / 2 pers control right inside Shopping List */}
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="text-[9.5px] font-bold uppercase text-[#6B5B4D]">
              Porții Lot {activeCycle}
            </span>
            <div className="flex rounded-xl border border-[#C8B89A] bg-white p-0.5">
              {([1, 2] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChangeLotServings(selectedWeek, activeCycle, n)}
                  className={`rounded-lg px-2 py-1 text-[10.5px] font-extrabold transition ${
                    currentPlan.lotServings === n
                      ? n === 2
                        ? 'bg-[#A97A38] text-white'
                        : 'bg-[#2C241E] text-[#F6ECE0]'
                      : 'text-[#5C4E42]'
                  }`}
                >
                  {n} pers
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DAC4] pt-2.5">
          <span className="text-[11px] font-bold text-[#355E43] tabular-nums">
            Proaspete bifate: {freshDone}/{freshTotal}
          </span>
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
                  <Copy className="h-3.5 w-3.5" /> Copiază pt. WhatsApp
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onResetShoppingChecks(selectedWeek, activeCycle)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#D4C4A6] bg-[#EFE7D6] px-2.5 py-1.5 text-[11px] font-bold text-[#4E4136] hover:bg-[#E2D4BA]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Resetează
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 1: DE CUMPĂRAT ACUM — PROASPĂT (strictly esteCamara: false) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h4 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#264E34]">
            1. De cumpărat acum — Proaspăt ({currentPlan.coversLabel})
          </h4>
          <span className="rounded-full bg-[#355E43]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#264E34]">
            {currentPlan.freshCount} produse
          </span>
        </div>

        {currentPlan.freshAisles.map((grp) => (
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
                const checkKey = makeShoppingCheckKey(selectedWeek, activeCycle, 'fresh', item.key);
                const done = Boolean(prefs.shoppingChecked[checkKey]);

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onToggleShoppingItem(checkKey)}
                    className={`flex w-full items-start justify-between gap-2 rounded-xl px-2 py-1.5 text-left transition ${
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
                          className={`text-xs font-bold leading-snug ${
                            done ? 'text-[#6B7E6F] line-through' : 'text-[#2C241E]'
                          }`}
                        >
                          {item.name}
                        </div>
                        <div className="mt-0.5 text-[10px] leading-snug text-[#6E5C49]">
                          <span className="font-semibold text-[#8E5B17]">Folosit pentru:</span>{' '}
                          {item.usedFor.join(' · ')}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11.5px] font-extrabold tabular-nums ${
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

        {/* Manual Items for This Cycle */}
        {cycleManualItems.length > 0 && (
          <div className="rounded-2xl border border-[#C69A52]/55 bg-[#FBF6EA] p-3">
            <div className="mb-2 text-xs font-extrabold text-[#6E4D1B]">
              📝 Adăugate manual ({cycleManualItems.length})
            </div>
            <div className="space-y-1.5">
              {cycleManualItems.map((m) => (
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

      {/* SECTION 2: VERIFICĂ ÎN CĂMARĂ / CONGELATOR (Collapsible — esteCamara: true) */}
      <div className="rounded-2xl border border-[#C8B89A] bg-[#F4ECDD] p-3">
        <button
          type="button"
          onClick={() => setPantryExpanded((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div className="flex items-start gap-2">
            <Archive className="mt-0.5 h-4 w-4 shrink-0 text-[#6E4D1B]" />
            <div>
              <div className="font-display text-xs font-extrabold uppercase tracking-wider text-[#5E3A0E]">
                2. Verifică în Cămară / Congelator ({currentPlan.pantryCount} produse)
              </div>
              <div className="text-[10.5px] text-[#6B5B4D]">
                Rezistă în timp — iei din magazin DOAR dacă s-au terminat acasă
              </div>
            </div>
          </div>
          <span className="shrink-0 rounded-lg bg-white/80 p-1 text-[#5E3A0E]">
            {pantryExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {pantryExpanded && (
          <div className="mt-3 space-y-2.5 border-t border-[#DFD1B7] pt-3">
            {currentPlan.pantryAisles.map((grp) => (
              <div
                key={grp.aisle}
                className="rounded-xl border border-[#E2D4BA] bg-white/85 p-2.5"
              >
                <div className="mb-1.5 text-[11px] font-extrabold text-[#5E3A0E]">
                  {AISLE_ICONS[grp.aisle]} {grp.aisle}
                </div>
                <div className="space-y-1">
                  {grp.items.map((item) => {
                    const checkKey = makeShoppingCheckKey(
                      selectedWeek,
                      activeCycle,
                      'pantry',
                      item.key
                    );
                    const done = Boolean(prefs.shoppingChecked[checkKey]);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => onToggleShoppingItem(checkKey)}
                        className={`flex w-full items-start justify-between gap-2 rounded-lg px-2 py-1 text-left transition ${
                          done ? 'bg-[#E5EFE2]/70' : 'hover:bg-[#FAF6EC]'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-2">
                          <div
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              done
                                ? 'border-[#355E43] bg-[#355E43] text-white'
                                : 'border-[#B6A58A] bg-white'
                            }`}
                          >
                            {done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </div>
                          <div className="min-w-0">
                            <div
                              className={`text-[11.5px] font-semibold ${
                                done ? 'text-[#6B7E6F] line-through' : 'text-[#2C241E]'
                              }`}
                            >
                              {item.name}
                              {item.lockedToSinglePerson && (
                                <span className="ml-1.5 inline-block whitespace-nowrap rounded bg-[#E0EEF4] px-1.5 py-0.5 text-[9px] font-bold text-[#1F4B61]">
                                  doza ta (1 pers.)
                                </span>
                              )}
                            </div>
                            <div className="text-[9.5px] text-[#7A6B5C]">
                              Folosit pentru: {item.usedFor.join(' · ')}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 whitespace-nowrap text-[11px] font-bold text-[#4E4136] tabular-nums">
                          {formatQuantity(item.quantity, item.unit)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Manual Product Form */}
      <form
        onSubmit={handleSubmitManual}
        className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3"
      >
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#5C4E42]">
          Adaugă produs manual pentru {currentPlan.shopDayLabel}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={manualName}
            onChange={(e) => setManualName(e.target.value)}
            placeholder="ex. Hârtie de copt, Lămâi extra, Mărar proaspăt..."
            className="flex-1 rounded-xl border border-[#CFC0A5] bg-white px-3 py-2 text-xs text-[#2C241E]"
          />
          <div className="flex gap-1.5">
            <select
              value={manualAisle}
              onChange={(e) => setManualAisle(e.target.value as FreshAisleName)}
              className="flex-1 rounded-xl border border-[#CFC0A5] bg-white px-2.5 py-2 text-xs font-semibold text-[#2C241E] sm:flex-none"
            >
              {FRESH_AISLE_ORDER.map((a) => (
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
