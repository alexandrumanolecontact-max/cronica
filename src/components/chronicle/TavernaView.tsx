import React, { useMemo, useState } from 'react';
import {
  Compass,
  Film,
  Gamepad2,
  ImagePlus,
  MapPin,
  Music,
  Search,
  Star,
  Trash2,
  Tv,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { savePhotoBlob } from '../../lib/photoStore';
import type { ExperienceCategory } from '../../types/cronica';
import { CronicaPhoto } from '../CronicaPhoto';

export const EXPERIENCE_CATEGORIES: {
  id: ExperienceCategory;
  label: string;
  short: string;
  placeholder: string;
  color: string;
  bg: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'film',
    label: 'Film',
    short: 'Filme',
    placeholder: 'ex. Dune: Part Two / Interstellar',
    color: '#7A4230',
    bg: '#F4E3DA',
    icon: Film,
  },
  {
    id: 'serial',
    label: 'Serial',
    short: 'Seriale',
    placeholder: 'ex. Frieren: Beyond Journey’s End / Dark',
    color: '#445C73',
    bg: '#E1EAF1',
    icon: Tv,
  },
  {
    id: 'restaurant',
    label: 'Restaurant / Cafenea',
    short: 'Localuri',
    placeholder: 'ex. Toujours Iași / Cafea de specialitate Copou',
    color: '#8E5B24',
    bg: '#F6E8D3',
    icon: UtensilsCrossed,
  },
  {
    id: 'joc',
    label: 'Joc Video',
    short: 'Jocuri',
    placeholder: 'ex. Elden Ring / The Witcher 3 / Baldur’s Gate 3',
    color: '#5A4678',
    bg: '#EAE3F4',
    icon: Gamepad2,
  },
  {
    id: 'iesire',
    label: 'Ieșire / Concert',
    short: 'Ieșiri',
    placeholder: 'ex. Concert Filarmonică / Seară de boardgames',
    color: '#355E43',
    bg: '#DFECE3',
    icon: Music,
  },
  {
    id: 'vacanta',
    label: 'Vacanță / Excursie',
    short: 'Vacanțe',
    placeholder: 'ex. Weekend la Brașov / Drumeție Ceahlău',
    color: '#2F657A',
    bg: '#DDECF2',
    icon: Compass,
  },
];

export function getExperienceMeta(cat: ExperienceCategory) {
  return EXPERIENCE_CATEGORIES.find((c) => c.id === cat) || EXPERIENCE_CATEGORIES[0];
}

export const TavernaView: React.FC = () => {
  const { state, todayISO, cloudUser, addExperience, deleteExperience } = useCronica();

  const [category, setCategory] = useState<ExperienceCategory>('film');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO);
  const [rating, setRating] = useState(5);
  const [withWhom, setWithWhom] = useState('Cu iubita');
  const [location, setLocation] = useState('Iași');
  const [notes, setNotes] = useState('');
  const [photoPath, setPhotoPath] = useState<string | undefined>(undefined);

  const [filterCat, setFilterCat] = useState<'all' | ExperienceCategory>('all');
  const [query, setQuery] = useState('');

  const experiences = state.experiences || [];
  const activeMeta = getExperienceMeta(category);

  const stats = useMemo(() => {
    const filmsSeries = experiences.filter((e) => e.category === 'film' || e.category === 'serial').length;
    const dining = experiences.filter((e) => e.category === 'restaurant').length;
    const games = experiences.filter((e) => e.category === 'joc').length;
    const tripsOutings = experiences.filter((e) => e.category === 'vacanta' || e.category === 'iesire').length;
    const avgRating =
      experiences.length > 0
        ? (experiences.reduce((s, e) => s + (e.rating || 0), 0) / experiences.length).toFixed(1)
        : '—';
    return { filmsSeries, dining, games, tripsOutings, avgRating };
  }, [experiences]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return experiences.filter((e) => {
      if (filterCat !== 'all' && e.category !== filterCat) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        (e.withWhom || '').toLowerCase().includes(q) ||
        (e.location || '').toLowerCase().includes(q) ||
        (e.notes || '').toLowerCase().includes(q) ||
        e.date.includes(q)
      );
    });
  }, [experiences, filterCat, query]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const path = await savePhotoBlob('experiences', file, cloudUser?.id);
      setPhotoPath(path);
    } catch {
      // ignore invalid image
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addExperience({
      date: date || todayISO,
      category,
      title: title.trim(),
      rating,
      withWhom: withWhom.trim() || undefined,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      photoPath,
    });
    setTitle('');
    setNotes('');
    setPhotoPath(undefined);
  };

  return (
    <div className="space-y-4">
      {/* Intro & Summary Counters */}
      <div className="rounded-2xl border border-[#C8AE82] bg-gradient-to-br from-[#EFE4CE] to-[#E6D6B8] p-3.5">
        <div className="font-display text-sm font-bold text-[#2C241E]">
          Taverna & Pavilionul de Cultură
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-[#524336]">
          Viața nu e doar disciplină — păstrează aici filmele, serialele, localurile, jocurile și vacanțele care îți
          fac anii frumoși. Intră automat în <strong>Time Machine</strong>, <strong>Cronicar</strong> și{' '}
          <strong>Life Wrapped</strong>!
        </p>

        <div className="mt-3 grid grid-cols-4 gap-1.5 text-center">
          <div className="rounded-xl bg-[#FAF6EC]/90 p-2">
            <div className="font-display text-base font-bold text-[#7A4230] tabular-nums">{stats.filmsSeries}</div>
            <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Filme/Ser.</div>
          </div>
          <div className="rounded-xl bg-[#FAF6EC]/90 p-2">
            <div className="font-display text-base font-bold text-[#8E5B24] tabular-nums">{stats.dining}</div>
            <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Localuri</div>
          </div>
          <div className="rounded-xl bg-[#FAF6EC]/90 p-2">
            <div className="font-display text-base font-bold text-[#5A4678] tabular-nums">{stats.games}</div>
            <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Jocuri</div>
          </div>
          <div className="rounded-xl bg-[#FAF6EC]/90 p-2">
            <div className="font-display text-base font-bold text-[#2F657A] tabular-nums">{stats.tripsOutings}</div>
            <div className="text-[9px] font-bold uppercase text-[#6B5B4D]">Vacanțe</div>
          </div>
        </div>
      </div>

      {/* Add Experience Form */}
      <form onSubmit={handleSubmit} className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5">
        <div className="text-xs font-bold text-[#2C241E]">Înregistrează o Experiență Nouă</div>

        {/* Category Pills */}
        <div className="grid grid-cols-3 gap-1.5">
          {EXPERIENCE_CATEGORIES.map((c) => {
            const Icon = c.icon;
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                  active
                    ? 'border-[#2C241E] bg-[#2C241E] text-[#FFF4DE] shadow-xs'
                    : 'border-[#D4C4A6] bg-[#FAF6EC] text-[#4E4136] hover:bg-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate">{c.short}</span>
              </button>
            );
          })}
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={activeMeta.placeholder}
          className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-semibold text-[#2C241E]"
        />

        {/* Rating + Date */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5">
            <span className="mr-1 text-[10px] font-bold uppercase text-[#6B5B4D]">Notă:</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className="p-0.5 transition hover:scale-110"
                aria-label={`Notă ${n} stele`}
              >
                <Star
                  className={`h-4 w-4 ${
                    n <= rating ? 'fill-[#D89A36] text-[#D89A36]' : 'text-[#CFC3AE]'
                  }`}
                />
              </button>
            ))}
          </div>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs font-bold text-[#2C241E] tabular-nums"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={withWhom}
            onChange={(e) => setWithWhom(e.target.value)}
            placeholder="Cu cine (ex. Cu iubita)"
            className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs text-[#2C241E]"
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Unde (ex. Iași / Acasă)"
            className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs text-[#2C241E]"
          />
        </div>

        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Impresii, replică memorabilă, ce ai comandat sau de ce vrei să-ți amintești..."
          className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs text-[#2C241E]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C6B698] bg-[#FAF6EC] px-3 py-1.5 text-xs font-semibold text-[#4E4136] hover:bg-white">
            <ImagePlus className="h-4 w-4 text-[#9E6E3B]" />
            {photoPath ? 'Poză salvată (Blob) ✓' : 'Poză amintire'}
            <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
          </label>
          <button
            type="submit"
            className="rounded-xl bg-[#8E5B24] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#75491B]"
          >
            Salvează în Tavernă
          </button>
        </div>

        {photoPath && (
          <CronicaPhoto
            photoPath={photoPath}
            alt="Previzualizare experiență"
            className="max-h-36 w-full rounded-xl object-cover"
          />
        )}
      </form>

      {/* Search & Category Filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8A7A68]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Caută un film, restaurant, joc, oraș sau persoană..."
            className="w-full rounded-xl border border-[#D4C4A6] bg-[#FAF6EC] py-2 pl-8 pr-3 text-xs text-[#2C241E]"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setFilterCat('all')}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
              filterCat === 'all' ? 'bg-[#2C241E] text-[#FFF4DE]' : 'bg-[#E6DAC4] text-[#5C4E42]'
            }`}
          >
            Toate ({experiences.length})
          </button>
          {EXPERIENCE_CATEGORIES.map((c) => {
            const count = experiences.filter((e) => e.category === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setFilterCat(c.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  filterCat === c.id ? 'bg-[#2C241E] text-[#FFF4DE]' : 'bg-[#E6DAC4] text-[#5C4E42]'
                }`}
              >
                {c.short} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Cultural Experiences Feed */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CDBEA3] bg-[#FAF6EC] p-6 text-center text-xs text-[#6B5B4D]">
          {experiences.length === 0 ? (
            <>
              Taverna e încă liniștită. Adaugă ultimul film văzut, un restaurant fain din Iași sau un joc care ți-a
              plăcut — peste 5 ani o să îți placă enorm să le revezi!
            </>
          ) : (
            'Nicio experiență nu corespunde filtrului ales.'
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((exp) => {
            const meta = getExperienceMeta(exp.category);
            const Icon = meta.icon;
            return (
              <article
                key={exp.id}
                className="overflow-hidden rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] shadow-2xs"
              >
                {(exp.photoPath || exp.photoDataUrl) && (
                  <CronicaPhoto
                    photoPath={exp.photoPath}
                    legacyDataUrl={exp.photoDataUrl}
                    alt={exp.title}
                    className="max-h-48 w-full object-cover"
                  />
                )}
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          style={{ backgroundColor: meta.bg, color: meta.color }}
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                        >
                          <Icon className="h-3 w-3" /> {meta.label}
                        </span>
                        <span className="text-[10px] font-bold text-[#7A6A5A] tabular-nums">{exp.date}</span>
                        <span className="inline-flex items-center gap-0.5">
                          {Array.from({ length: 5 }, (_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                i < exp.rating ? 'fill-[#D89A36] text-[#D89A36]' : 'text-[#DDD1BC]'
                              }`}
                            />
                          ))}
                        </span>
                      </div>
                      <h5 className="mt-1 font-display text-sm font-bold text-[#2C241E]">{exp.title}</h5>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteExperience(exp.id)}
                      className="rounded p-1 text-[#A49482] hover:text-[#9A3A29]"
                      aria-label="Șterge experiență"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {(exp.withWhom || exp.location) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#5C4E42]">
                      {exp.withWhom && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3 text-[#9E6E3B]" /> {exp.withWhom}
                        </span>
                      )}
                      {exp.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[#355E43]" /> {exp.location}
                        </span>
                      )}
                    </div>
                  )}

                  {exp.notes && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4E4136]">{exp.notes}</p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
