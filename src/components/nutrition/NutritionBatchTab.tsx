import React, { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flame,
} from 'lucide-react';
import {
  computeBatchCookingPlan,
  formatQuantity,
  getRotationWeekId,
  getRotationWeekPlan,
  getSeasonForWeek,
  getWeekDateRangeLabel,
} from '../../engine/nutritionEngine';
import { copyTextToClipboard } from '../../lib/nutritionStorage';
import type {
  AggregatedIngredient,
  BatchLotKey,
  BatchLotSummary,
  NutritionPreferencesState,
} from '../../types/nutrition';

interface NutritionBatchTabProps {
  selectedWeek: number;
  year: number;
  prefs: NutritionPreferencesState;
  onSelectWeek: (weekNum: number) => void;
  onToggleBatchLotDone: (weekNum: number, lotKey: BatchLotKey) => void;
}

const IngredientGroupBox: React.FC<{
  title: string;
  items: AggregatedIngredient[];
  accent: string;
}> = ({ title, items, accent }) => {
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl border border-[#E6DAC4] bg-white/85 p-2.5">
      <div className={`mb-1.5 text-[10.5px] font-extrabold uppercase tracking-wider ${accent}`}>
        {title}
      </div>
      <ul className="divide-y divide-[#EFE5D1]">
        {items.map((item) => (
          <li
            key={item.key}
            className="flex items-baseline justify-between gap-2 py-1 text-[11.5px]"
          >
            <span className="text-[#3B3128]">{item.name}</span>
            <span className="shrink-0 font-extrabold text-[#2C241E] tabular-nums">
              {formatQuantity(item.quantity, item.unit)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const NutritionBatchTab: React.FC<NutritionBatchTabProps> = ({
  selectedWeek,
  year,
  prefs,
  onSelectWeek,
  onToggleBatchLotDone,
}) => {
  const [copiedLot, setCopiedLot] = useState<string | null>(null);

  const season = useMemo(() => getSeasonForWeek(selectedWeek, year), [selectedWeek, year]);
  const rotationPlan = useMemo(() => getRotationWeekPlan(selectedWeek), [selectedWeek]);
  const lots = useMemo(
    () => computeBatchCookingPlan(selectedWeek, prefs, season),
    [selectedWeek, prefs, season]
  );

  const handleCopyLotForGemini = async (lot: BatchLotSummary) => {
    const mealsLines = lot.meals
      .map(
        (m) =>
          `- ${m.title} (${m.totalPortions} ${m.totalPortions === 1 ? 'porție' : 'porții'} — ${m.dayLabels.join(', ')})`
      )
      .join('\n');
    const allIngs = [...lot.meats, ...lot.sidesAndBase, ...lot.vegetables]
      .map((i) => `- ${i.name}: ${formatQuantity(i.quantity, i.unit)}`)
      .join('\n');
    const prompt = [
      `Fă-mi un plan de execuție eficient, în paralel (cuptor + aragaz), pentru sesiunea mea de Batch Cooking:`,
      `🍲 ${lot.title} (Săptămâna ${selectedWeek}/52 · Sezon: ${season.nume})`,
      ``,
      `Preparate de gătit în această sesiune:`,
      mealsLines,
      ``,
      `Total ingrediente cântărite pentru toată sesiunea:`,
      allIngs,
      ``,
      `Condimente: ${lot.spices.join(', ')}`,
      ``,
      `Reguli: legume gătite moale (digestie blândă), fără prăjeli, uleiul de măsline pus la final pentru protecție anti-LDL. Dă-mi pașii în ordine cronologică astfel încât să termin în ~${lot.estimatedMinutes} min.`,
    ].join('\n');

    const ok = await copyTextToClipboard(prompt);
    if (ok) {
      setCopiedLot(lot.lotKey);
      window.setTimeout(() => setCopiedLot(null), 2000);
    }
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
            Săptămâna {selectedWeek}/52 · Ciclul S{getRotationWeekId(selectedWeek)}
          </div>
          <div className="text-[10.5px] font-medium text-[#5C4E42]">
            {rotationPlan.nume} ({getWeekDateRangeLabel(selectedWeek, year)}) · {season.nume}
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

      {/* Info Banner */}
      <div className="rounded-xl border border-[#C69A52]/50 bg-[#FCF4E1] px-3 py-2 text-[11px] leading-relaxed text-[#61451B]">
        <ChefHat className="mr-1 inline h-3.5 w-3.5 text-[#A97A38]" />
        Cantitățile de mai jos sunt <strong>deja calculate</strong> pentru combinația ta de{' '}
        <strong>1× / 2×</strong> și toate <strong>Swap-urile</strong> din săptămâna {selectedWeek}.
      </div>

      {lots.length === 0 ? (
        <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-5 text-center text-xs text-[#6B5B4D]">
          Nu există mese de tip „Batch 3-4 zile” în săptămâna selectată (ai înlocuit toate mesele cu
          variante rapide).
        </div>
      ) : (
        lots.map((lot) => {
          const doneKey = `${selectedWeek}:${lot.lotKey}`;
          const isDone = Boolean(prefs.batchLotsChecked[doneKey]);
          const isProaspat = lot.lotKey === 'Proaspat';

          return (
            <div
              key={lot.lotKey}
              className={`rounded-2xl border p-3.5 transition ${
                isDone
                  ? 'border-[#355E43]/55 bg-[#E5EFE2]'
                  : isProaspat
                    ? 'border-[#D8CAB0] bg-[#FAF6EC]'
                    : 'border-[#C69A52]/65 bg-[#FBF6EA]'
              }`}
            >
              {/* Lot Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        isProaspat
                          ? 'bg-[#E6DAC4] text-[#4E4136]'
                          : 'bg-[#A97A38] text-white'
                      }`}
                    >
                      <Flame className="h-3 w-3" /> {lot.lotKey}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#6B5B4D]">
                      <Clock className="h-3 w-3" /> ~{lot.estimatedMinutes} min
                    </span>
                  </div>
                  <h4 className="mt-1 font-display text-sm font-extrabold text-[#2C241E]">
                    {lot.title}
                  </h4>
                  <p className="text-[11px] text-[#5C4E42]">{lot.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleBatchLotDone(selectedWeek, lot.lotKey)}
                  className={`shrink-0 inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                    isDone
                      ? 'border-[#355E43] bg-[#355E43] text-white'
                      : 'border-[#C6B698] bg-white text-[#2C241E] hover:bg-[#EFE7D6]'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  {isDone ? 'Gătit ✓' : 'Bifează'}
                </button>
              </div>

              {/* Dishes Included */}
              <div className="mt-3 space-y-1.5">
                {lot.meals.map((m) => (
                  <div
                    key={m.mealId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E6DAC4] bg-white/90 px-2.5 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#2C241E]">{m.title}</div>
                      <div className="text-[10.5px] text-[#6B5B4D]">{m.dayLabels.join(' · ')}</div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#EFE7D6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#6E4D1B] tabular-nums">
                      {m.totalPortions} {m.totalPortions === 1 ? 'porție' : 'porții'}
                    </span>
                  </div>
                ))}
              </div>

              {/* Aggregated Ingredients: Meat, Sides, Veg */}
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <IngredientGroupBox
                  title="Carne & Proteină"
                  items={lot.meats}
                  accent="text-[#8E3F1C]"
                />
                <IngredientGroupBox
                  title="Garnitură & Bază"
                  items={lot.sidesAndBase}
                  accent="text-[#7A561E]"
                />
                <IngredientGroupBox
                  title="Legume de gătit"
                  items={lot.vegetables}
                  accent="text-[#2E6340]"
                />
              </div>

              {/* Spices + Copy for Gemini */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DAC4] pt-2.5">
                <div className="flex flex-1 flex-wrap items-center gap-1">
                  <span className="text-[10px] font-bold uppercase text-[#6B5B4D]">
                    Condimente lot:
                  </span>
                  {lot.spices.map((sp, i) => (
                    <span
                      key={i}
                      className="rounded-full border border-[#DECFA8] bg-white px-2 py-0.5 text-[10px] font-medium text-[#5A462B]"
                    >
                      {sp}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyLotForGemini(lot)}
                  className={`shrink-0 inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                    copiedLot === lot.lotKey
                      ? 'border-[#355E43] bg-[#355E43] text-white'
                      : 'border-[#C6B698] bg-white text-[#2C241E] hover:bg-[#EFE7D6]'
                  }`}
                >
                  {copiedLot === lot.lotKey ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Copiat ✓
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#A97A38]" /> Copiază planul pt. Gemini
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
