import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Flame,
  Refrigerator,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  SLOT_TIMES,
  buildGeminiRecipePrompt,
  formatShortQuantity,
} from '../../engine/nutritionEngine';
import { copyTextToClipboard } from '../../lib/nutritionStorage';
import type { ResolvedMealSlot, SeasonRecord } from '../../types/nutrition';

interface MealCardProps {
  slot: ResolvedMealSlot;
  season: SeasonRecord;
  checked: boolean;
  isNextNow?: boolean;
  onToggleEaten: () => void;
  onChangeServings: (servings: 1 | 2) => void;
}

export const MealCard: React.FC<MealCardProps> = ({
  slot,
  season,
  checked,
  isNextNow = false,
  onToggleEaten,
  onChangeServings,
}) => {
  const [ingredientsOpen, setIngredientsOpen] = useState(true);
  const [copiedGemini, setCopiedGemini] = useState(false);

  const { meal, servings, lotCycle, lotPortionLabel, isLotCooked, ingredients } = slot;

  const handleCopyGemini = async () => {
    const prompt = buildGeminiRecipePrompt(slot, season);
    const ok = await copyTextToClipboard(prompt);
    if (ok) {
      setCopiedGemini(true);
      window.setTimeout(() => setCopiedGemini(false), 2000);
    }
  };

  return (
    <div
      className={`rounded-2xl border p-3.5 transition ${
        checked
          ? 'border-[#355E43]/55 bg-[#E5EFE2]'
          : isNextNow
            ? 'border-[#B57F2E] bg-[#FCF6E8] ring-1 ring-[#D8A754]/50'
            : 'border-[#D8CAB0] bg-[#FAF6EC]'
      }`}
    >
      {/* Top Row: Eaten checkbox + Slot label + Discreet [1× | 2×] toggle */}
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onToggleEaten}
          className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
        >
          <div
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
              checked
                ? 'border-[#355E43] bg-[#355E43] text-white'
                : 'border-[#A7967A] bg-white'
            }`}
            aria-label={checked ? 'Marcat ca mâncat' : 'Bifează mâncat'}
          >
            {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#355E43]">
                <Utensils className="mr-1 inline h-3 w-3" />
                {slot.slotLabel}
              </span>
              <span className="text-[10.5px] font-medium text-[#756555] tabular-nums">
                {SLOT_TIMES[slot.slot]}
              </span>
              {isNextNow && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#A97A38] px-1.5 py-0.5 text-[9px] font-bold text-white">
                  <Sparkles className="h-2.5 w-2.5" /> ACUM
                </span>
              )}
              {checked && (
                <span className="rounded-full bg-[#355E43]/15 px-1.5 py-0.5 text-[9.5px] font-bold text-[#254A31]">
                  Mâncat ✓
                </span>
              )}
            </div>

            <h4
              className={`mt-0.5 text-[13.5px] font-extrabold leading-snug ${
                checked ? 'text-[#24432E]' : 'text-[#2C241E]'
              }`}
            >
              {meal.titlu}
            </h4>
          </div>
        </button>

        {/* Discreet [1× / 2×] Quick Multiplier (updates Lot A/B on Lunch, or just this meal on Fast Meals) */}
        <div
          className="flex shrink-0 items-center rounded-xl border border-[#CFC0A5] bg-[#EFE7D6] p-0.5"
          title={
            lotCycle
              ? `Porții pentru întreg Lot ${lotCycle} (macro-urile rămân strict pt. 1 pers.)`
              : 'Porții de gătit pentru această masă (macro-urile rămân strict pt. 1 pers.)'
          }
        >
          {([1, 2] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChangeServings(n)}
              className={`rounded-lg px-2 py-1 text-[10.5px] font-extrabold tabular-nums transition ${
                servings === n
                  ? n === 2
                    ? 'bg-[#A97A38] text-white shadow-xs'
                    : 'bg-[#2C241E] text-[#F6ECE0] shadow-xs'
                  : 'text-[#6B5B4D] hover:text-[#2C241E]'
              }`}
            >
              {n}×
            </button>
          ))}
        </div>
      </div>

      {/* Badges row: Batch Lot Portion + Ready-in-Fridge badge + Protein Powder */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {lotPortionLabel ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#C69A52]/65 bg-[#F7E8C9] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#6E4D1B]">
            <Flame className="h-3 w-3 shrink-0" />
            {lotPortionLabel}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#C8D6C6] bg-[#EDF4EB] px-2 py-0.5 text-[10px] font-bold text-[#2E543B]">
            <Clock className="h-3 w-3" />
            Rapid {meal.timpMinute} min
          </span>
        )}

        {isLotCooked && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#355E43] px-2 py-0.5 text-[10px] font-bold text-white">
            <Refrigerator className="h-3 w-3" />
            Gătit & gata în frigider ✓
          </span>
        )}

        {meal.continePudraProteica && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#2E627C]/15 px-2 py-0.5 text-[10px] font-bold text-[#1F4B61]">
            ⚡ Include Proteina (2 cupe)
          </span>
        )}
      </div>

      {/* Visual Description */}
      <p className="mt-2 rounded-xl border border-[#E6DAC4] bg-white/75 px-2.5 py-2 text-[11.5px] leading-relaxed text-[#4C4035]">
        {meal.descriereVizuala}
      </p>

      {/* Ingredients & Spices Section */}
      <div className="mt-2.5">
        <button
          type="button"
          onClick={() => setIngredientsOpen((v) => !v)}
          className="flex w-full items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-[#5C4E42]"
        >
          <span>
            Ingrediente / zi ({servings === 2 ? '2 persoane — dublat pt. gătit' : '1 persoană'})
          </span>
          {ingredientsOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {ingredientsOpen && (
          <div className="mt-1.5 space-y-2">
            <ul className="divide-y divide-[#EBE0CB] rounded-xl border border-[#E6DAC4] bg-white/80 px-2.5 py-1">
              {ingredients.map((ing, idx) => (
                <li
                  key={`${ing.rawName}-${idx}`}
                  className="flex items-baseline justify-between gap-2 py-1 text-[11.5px]"
                >
                  <span className="min-w-0 text-[#3B3128]">
                    {ing.displayName}
                    {ing.lockedToSinglePerson && servings === 2 && (
                      <span className="ml-1.5 inline-block whitespace-nowrap rounded bg-[#E0EEF4] px-1.5 py-0.5 text-[9.5px] font-bold text-[#25526B]">
                        strict 1 pers.
                      </span>
                    )}
                  </span>
                  <span
                    className={`shrink-0 font-extrabold tabular-nums ${
                      servings === 2 && !ing.lockedToSinglePerson
                        ? 'text-[#8E5B17]'
                        : 'text-[#2C241E]'
                    }`}
                  >
                    {formatShortQuantity(ing.scaledQuantity, ing.unitate)}
                  </span>
                </li>
              ))}
            </ul>

            {meal.condimente.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] font-bold uppercase text-[#6B5B4D]">Condimente:</span>
                {meal.condimente.map((sp, i) => (
                  <span
                    key={i}
                    className="rounded-full border border-[#DECFA8] bg-[#F5ECD9] px-2 py-0.5 text-[10px] font-medium text-[#5A462B]"
                  >
                    {sp}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer: Strictly 1-person macros (all 6 values!) + 1-tap Copy for Gemini */}
      <div className="mt-3 space-y-2 border-t border-[#E4D7C0] pt-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
            <span className="rounded-lg bg-[#EFE7D6] px-2 py-0.5 text-[#2C241E]">
              {meal.macroPer1Persoana.kcal} kcal
            </span>
            <span className="rounded-lg bg-[#E4EFE4] px-2 py-0.5 text-[#264E34]">
              {meal.macroPer1Persoana.proteina}g P
            </span>
            <span className="rounded-lg bg-[#F5EAE2] px-2 py-0.5 text-[#8E3F1C]">
              {meal.macroPer1Persoana.grasimiSaturate}g sat
            </span>
            {servings === 2 && (
              <span className="text-[10px] font-semibold text-[#6B5B4D]">(1 pers.)</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopyGemini}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition active:scale-95 ${
              copiedGemini
                ? 'border-[#355E43] bg-[#355E43] text-white'
                : 'border-[#C6B698] bg-white text-[#2C241E] hover:bg-[#EFE7D6]'
            }`}
            title="Copiază ingredientele, descrierea și condimentele ca să ceri rețeta pas cu pas în Gemini"
          >
            {copiedGemini ? (
              <>
                <Check className="h-3.5 w-3.5 stroke-[2.5]" /> Copiat ✓
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#A97A38]" /> Copiază pt. Gemini
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10.5px] font-semibold text-[#6B5B4D] tabular-nums">
          <span>
            Carbs: <strong className="text-[#4C4035]">{meal.macroPer1Persoana.carbohidrati}g</strong>
          </span>
          <span>
            Grăsimi:{' '}
            <strong className="text-[#4C4035]">{meal.macroPer1Persoana.grasimiTotale}g</strong>
          </span>
          <span>
            Fibre: <strong className="text-[#2E6340]">{meal.macroPer1Persoana.fibre}g</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
