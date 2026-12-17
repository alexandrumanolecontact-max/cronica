import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  GitBranch,
  GraduationCap,
  Plus,
  Quote,
  ScrollText,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import { addDaysISO, daysBetweenISO } from '../../engine/cityEngine';
import type { BookItem } from '../../types/cronica';
import { LiveReadingTimer } from '../library/LiveReadingTimer';

const COVER_COLORS = ['#355E43', '#446072', '#8C4E32', '#6C4A6E', '#9C7336', '#2F4858'];
const DAY_NAMES = ['', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];
const STATUS_LABELS: Record<BookItem['status'], string> = {
  queued: 'De citit',
  reading: 'În curs',
  finished: 'Terminată',
};

const MONTHS_RO_SHORT = [
  'ianuarie',
  'februarie',
  'martie',
  'aprilie',
  'mai',
  'iunie',
  'iulie',
  'august',
  'septembrie',
  'octombrie',
  'noiembrie',
  'decembrie',
];

function formatDateRo(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_RO_SHORT[(m || 1) - 1]} ${y}`;
}

export const LibraryModule: React.FC = () => {
  const {
    state,
    city,
    todayISO,
    addBook,
    updateBook,
    deleteBook,
    addBookChapterNote,
    addBookQuote,
    deleteBookQuote,
    logReadingSession,
    addFacultyCourse,
    incrementFacultySession,
    deleteFacultyCourse,
  } = useCronica();

  const [tab, setTab] = useState<'shelf' | 'quotes' | 'log' | 'faculty'>('shelf');
  const [statusFilter, setStatusFilter] = useState<'all' | BookItem['status']>('all');
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);

  // Quick Reading Session form
  const activeBooks = state.books.filter((b) => b.status !== 'finished');
  const [selectedBookId, setSelectedBookId] = useState<string>(activeBooks[0]?.id || state.books[0]?.id || '');
  const [pagesRead, setPagesRead] = useState(15);
  const [minutesRead, setMinutesRead] = useState(20);
  const [sessionNote, setSessionNote] = useState('');
  const [showManualLog, setShowManualLog] = useState(false);

  // Chapter note & Quote inline inputs
  const [chapterLabel, setChapterLabel] = useState('');
  const [chapterText, setChapterText] = useState('');
  const [quoteText, setQuoteText] = useState('');
  const [quotePage, setQuotePage] = useState('');
  const [quoteSearch, setQuoteSearch] = useState('');

  // Add Book form
  const [showAddBook, setShowAddBook] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newTotalPages, setNewTotalPages] = useState(300);
  const [newCategory, setNewCategory] = useState('Sănătate & Longevitate');
  const [newStatus, setNewStatus] = useState<BookItem['status']>('reading');
  const [newColor, setNewColor] = useState(COVER_COLORS[0]);

  // Faculty course form
  const [courseName, setCourseName] = useState('');
  const [courseDay, setCourseDay] = useState(1);
  const [courseSlot, setCourseSlot] = useState('10:00 – 12:00');
  const [courseType, setCourseType] = useState<'curs' | 'laborator' | 'proiect' | 'examen'>('laborator');

  // Compute real average daily reading pace (pages/day over last 30 days or active reading sessions)
  const readingPace = useMemo(() => {
    const recent = state.readingSessions.filter((r) => daysBetweenISO(r.date, todayISO) <= 30);
    if (recent.length === 0) return { pagesPerDay: 15, isReal: false };
    const totalP = recent.reduce((s, r) => s + r.pagesRead, 0);
    const earliest = recent.reduce((min, r) => (r.date < min ? r.date : min), todayISO);
    const span = Math.max(1, Math.min(30, daysBetweenISO(earliest, todayISO) + 1));
    return { pagesPerDay: Math.max(2, Math.round(totalP / span)), isReal: true };
  }, [state.readingSessions, todayISO]);

  // 3-Branch Library Skill Tree
  const librarySkills = useMemo(() => {
    const buckets = {
      health: 0,
      business: 0,
      science: 0,
    };
    const bookMap = new Map(state.books.map((b) => [b.id, b]));
    for (const s of state.readingSessions) {
      const cat = (bookMap.get(s.bookId)?.category || '').toLowerCase();
      if (cat.includes('sănăt') || cat.includes('longev') || cat.includes('nutri') || cat.includes('psih')) {
        buckets.health += s.pagesRead;
      } else if (cat.includes('busin') || cat.includes('foto') || cat.includes('finan') || cat.includes('strat')) {
        buckets.business += s.pagesRead;
      } else {
        buckets.science += s.pagesRead;
      }
    }
    const facultyPts = state.facultyCourses.reduce((s, c) => s + (c.completedSessions || 0) * 18, 0);
    buckets.science += facultyPts;

    const toLv = (p: number) => {
      const lv = Math.min(10, Math.floor(p / 180) + 1);
      const pct = lv >= 10 ? 100 : Math.round(((p % 180) / 180) * 100);
      return { lv, pct, p };
    };
    return [
      { id: 'h', name: 'Sănătate & Minte', accent: '#355E43', ...toLv(buckets.health) },
      { id: 'b', name: 'Business & Foto', accent: '#B57F2E', ...toLv(buckets.business) },
      { id: 's', name: 'Știință & Construcții', accent: '#446072', ...toLv(buckets.science) },
    ];
  }, [state.books, state.readingSessions, state.facultyCourses]);

  // All Quotes & Chapter Notes across ALL books for instant search
  const allQuotesAndNotes = useMemo(() => {
    const q = quoteSearch.trim().toLowerCase();
    const list: { id: string; bookId: string; bookTitle: string; kind: 'citat' | 'capitol'; header: string; text: string; date: string }[] = [];
    for (const b of state.books) {
      for (const qt of b.quotes || []) {
        list.push({
          id: qt.id,
          bookId: b.id,
          bookTitle: b.title,
          kind: 'citat',
          header: qt.page ? `Citat · p. ${qt.page}` : 'Citat favorit',
          text: qt.text,
          date: qt.date,
        });
      }
      for (const ch of b.chapterNotes || []) {
        list.push({
          id: ch.id,
          bookId: b.id,
          bookTitle: b.title,
          kind: 'capitol',
          header: ch.chapter,
          text: ch.text,
          date: ch.date,
        });
      }
    }
    return list
      .filter(
        (item) =>
          !q ||
          item.text.toLowerCase().includes(q) ||
          item.bookTitle.toLowerCase().includes(q) ||
          item.header.toLowerCase().includes(q)
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.books, quoteSearch]);

  const filteredBooks = useMemo(() => {
    return state.books.filter((b) => statusFilter === 'all' || b.status === statusFilter);
  }, [state.books, statusFilter]);

  const handleLogReading = (e: React.FormEvent) => {
    e.preventDefault();
    const book = state.books.find((b) => b.id === selectedBookId) || activeBooks[0];
    if (!book || pagesRead <= 0) return;
    logReadingSession({
      bookId: book.id,
      bookTitle: book.title,
      date: todayISO,
      pagesRead,
      durationMin: minutesRead,
      note: sessionNote.trim() || undefined,
    });
    setSessionNote('');
  };

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addBook({
      title: newTitle.trim(),
      author: newAuthor.trim() || 'Autor',
      category: newCategory,
      totalPages: Math.max(10, newTotalPages),
      currentPage: 0,
      status: newStatus,
      coverColor: newColor,
      startedAt: newStatus === 'reading' ? todayISO : undefined,
      notes: '',
      chapterNotes: [],
      quotes: [],
    });
    setNewTitle('');
    setNewAuthor('');
    setNewTotalPages(300);
    setShowAddBook(false);
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseName.trim()) return;
    addFacultyCourse({
      name: courseName.trim(),
      dayOfWeek: courseDay,
      timeSlot: courseSlot,
      type: courseType,
      mandatory: courseType !== 'curs',
      completedSessions: 0,
    });
    setCourseName('');
  };

  return (
    <div className="space-y-4">
      {/* Library Summary & Pace Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Pagini Citite</div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#2C241E] tabular-nums">
            {city.stats.totalPagesRead}
          </div>
        </div>
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Ritm Mediu</div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#446072] tabular-nums">
            {readingPace.pagesPerDay} p/zi
          </div>
        </div>
        <div className="rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">Cărți Gata</div>
          <div className="mt-0.5 font-display text-lg font-bold text-[#355E43] tabular-nums">
            {city.stats.totalBooksFinished} / {state.books.length}
          </div>
        </div>
      </div>

      {/* 3-Branch Library Skill Tree */}
      <div className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5C4E42]">
          <GitBranch className="h-3.5 w-3.5 text-[#446072]" /> Skill Tree — Cunoaștere
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {librarySkills.map((sk) => (
            <div key={sk.id} className="rounded-xl bg-[#EFE7D6] p-2 text-center">
              <div className="truncate text-[10px] font-bold text-[#2C241E]">{sk.name}</div>
              <div className="mt-0.5 font-display text-xs font-bold tabular-nums" style={{ color: sk.accent }}>
                Lv {sk.lv}
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#D9CCB4]">
                <div style={{ width: `${Math.max(6, sk.pct)}%`, backgroundColor: sk.accent }} className="h-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#E6DAC4] p-1">
        {[
          { id: 'shelf', label: 'Goodreads' },
          { id: 'quotes', label: `Citate (${allQuotesAndNotes.length})` },
          { id: 'log', label: `Sesiuni (${state.readingSessions.length})` },
          { id: 'faculty', label: 'Facultate' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-1.5 py-2 text-[11px] font-bold transition ${
              tab === t.id ? 'bg-[#2C241E] text-[#F6ECE0]' : 'text-[#5C4E42] hover:bg-[#DDD0B6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'shelf' && (
        <div className="space-y-3.5">
          {/* LIVE READING STOPWATCH & PAGE AUTO-LOGGER */}
          {state.books.length > 0 && (
            <div className="space-y-2">
              <LiveReadingTimer
                books={state.books}
                selectedBookId={selectedBookId}
                onSelectBookId={setSelectedBookId}
                onSaveSession={(payload) =>
                  logReadingSession({
                    ...payload,
                    date: todayISO,
                  })
                }
              />

              <button
                type="button"
                onClick={() => setShowManualLog((v) => !v)}
                className="flex w-full items-center justify-center gap-1 rounded-xl border border-[#D8CAB0] bg-[#EFE7D6] py-1.5 text-[11px] font-bold text-[#5C4E42] hover:bg-[#E5D9C2]"
              >
                <ScrollText className="h-3.5 w-3.5 text-[#446072]" />
                {showManualLog ? 'Ascunde introducerea manuală' : 'Sau înregistrează manual o sesiune anterioară'}
              </button>

              {showManualLog && (
                <form
                  onSubmit={handleLogReading}
                  className="space-y-2.5 rounded-2xl border border-[#C6B698] bg-[#EFE7D6] p-3.5"
                >
                  <select
                    value={selectedBookId}
                    onChange={(e) => setSelectedBookId(e.target.value)}
                    className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-semibold text-[#2C241E]"
                  >
                    {state.books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} ({b.currentPage}/{b.totalPages} pag.)
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[11px] font-semibold text-[#5C4E42]">Pagini citite</span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={pagesRead}
                        onChange={(e) => setPagesRead(Number(e.target.value) || 0)}
                        className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-semibold text-[#5C4E42]">Minute</span>
                      <input
                        type="number"
                        min={2}
                        max={360}
                        value={minutesRead}
                        onChange={(e) => setMinutesRead(Number(e.target.value) || 0)}
                        className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-sm font-bold text-[#2C241E] tabular-nums"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={sessionNote}
                    onChange={(e) => setSessionNote(e.target.value)}
                    placeholder="Notiță rapidă de sesiune (opțional)..."
                    className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs text-[#2C241E]"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#446072] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#354E5E]"
                  >
                    Salvează Lectura (+{Math.round(pagesRead * 1.4)} Pergamente)
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Goodreads Status Filter Pills + Add Book Button */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1">
              {(['all', 'reading', 'queued', 'finished'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                    statusFilter === st ? 'bg-[#2C241E] text-[#F6ECE0]' : 'bg-[#EFE7D6] text-[#5C4E42]'
                  }`}
                >
                  {st === 'all' ? 'Toate' : STATUS_LABELS[st]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAddBook((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#2C241E] px-2.5 py-1.5 text-xs font-bold text-[#F6ECE0]"
            >
              <Plus className="h-3.5 w-3.5" /> Carte
            </button>
          </div>

          {showAddBook && (
            <form onSubmit={handleAddBook} className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Titlul cărții (din biblioteca ta fizică)..."
                className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-semibold text-[#2C241E]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  placeholder="Autor"
                  className="rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs text-[#2C241E]"
                />
                <input
                  type="number"
                  min={20}
                  value={newTotalPages}
                  onChange={(e) => setNewTotalPages(Number(e.target.value) || 200)}
                  placeholder="Total pagini"
                  className="rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-bold text-[#2C241E] tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="Sănătate & Longevitate">Sănătate & Longevitate</option>
                  <option value="Business & Fotografie">Business & Fotografie</option>
                  <option value="Psihologie & Obiceiuri">Psihologie & Obiceiuri</option>
                  <option value="Știință & Construcții">Știință & Construcții</option>
                  <option value="Ficțiune & Istorie">Ficțiune & Istorie</option>
                </select>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as BookItem['status'])}
                  className="rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="reading">În curs</option>
                  <option value="queued">De citit</option>
                  <option value="finished">Terminată</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {COVER_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewColor(c)}
                      style={{ backgroundColor: c }}
                      className={`h-6 w-6 rounded-full border-2 ${
                        newColor === c ? 'border-[#2C241E] scale-110' : 'border-transparent'
                      }`}
                    />
                  ))}
                </div>
                <button type="submit" className="rounded-xl bg-[#355E43] px-4 py-2 text-xs font-bold text-white">
                  Pune pe Raft
                </button>
              </div>
            </form>
          )}

          {/* Goodreads Books List */}
          <div className="space-y-2.5">
            {filteredBooks.map((book) => {
              const pct = Math.min(100, Math.round((book.currentPage / Math.max(1, book.totalPages)) * 100));
              const remainingPages = Math.max(0, book.totalPages - book.currentPage);
              const daysLeft = Math.ceil(remainingPages / Math.max(1, readingPace.pagesPerDay));
              const predictedFinish = addDaysISO(todayISO, daysLeft);
              const isExpanded = expandedBookId === book.id;

              return (
                <div key={book.id} className="rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3 shadow-xs">
                  <div className="flex gap-3">
                    <div
                      style={{ backgroundColor: book.coverColor }}
                      className="flex h-20 w-12 shrink-0 flex-col items-center justify-between rounded-lg p-1.5 text-[#FFF8EC] shadow-inner"
                    >
                      <BookOpen className="h-4 w-4 opacity-85" />
                      <span className="text-[10px] font-bold tabular-nums">{pct}%</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <div>
                          <div className="text-sm font-bold leading-tight text-[#2C241E]">{book.title}</div>
                          <div className="text-xs text-[#6B5B4D]">
                            {book.author} · <span className="text-[#446072]">{book.category}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteBook(book.id)}
                          className="rounded-lg p-1 text-[#9C8B7A] hover:text-[#9A3A29]"
                          aria-label="Șterge carte"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Status Selector & 5-Star Rating */}
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex gap-1">
                          {(['queued', 'reading', 'finished'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                updateBook(book.id, {
                                  status: st,
                                  startedAt: st === 'reading' ? book.startedAt || todayISO : book.startedAt,
                                  finishedAt: st === 'finished' ? todayISO : undefined,
                                })
                              }
                              className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold ${
                                book.status === st ? 'bg-[#355E43] text-white' : 'bg-[#EFE7D6] text-[#6B5B4D]'
                              }`}
                            >
                              {STATUS_LABELS[st]}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => updateBook(book.id, { rating: n })}
                              aria-label={`${n} stele`}
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${
                                  n <= (book.rating || 0) ? 'fill-[#D49B42] text-[#B37E29]' : 'text-[#D3C6AE]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E3D8C2]">
                          <div
                            style={{ width: `${pct}%`, backgroundColor: book.coverColor }}
                            className="h-full rounded-full transition-all duration-300"
                          />
                        </div>
                        <span className="text-[11px] font-bold text-[#4E4136] tabular-nums">
                          {book.currentPage}/{book.totalPages} p.
                        </span>
                      </div>

                      {/* Reading Pace Prediction Date! */}
                      {book.status === 'reading' && remainingPages > 0 && (
                        <div className="mt-1.5 flex items-center gap-1 rounded-lg bg-[#EBF1F4] px-2 py-1 text-[10px] font-semibold text-[#2E4D5E]">
                          <Calendar className="h-3 w-3 shrink-0" />
                          <span>
                            La {readingPace.pagesPerDay} pag/zi termini cartea pe{' '}
                            <strong>{formatDateRo(predictedFinish)}</strong> (~{daysLeft} zile)
                          </span>
                        </div>
                      )}

                      {book.status === 'finished' && (
                        <div className="mt-1 text-[10px] font-bold text-[#355E43]">
                          <CheckCircle2 className="mr-1 inline h-3 w-3" /> Finalizată {book.finishedAt || ''}
                        </div>
                      )}

                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <button
                          type="button"
                          onClick={() => setExpandedBookId(isExpanded ? null : book.id)}
                          className="font-bold text-[#446072] underline"
                        >
                          {isExpanded
                            ? 'Ascunde capitole & citate'
                            : `Capitole (${book.chapterNotes?.length || 0}) & Citate (${book.quotes?.length || 0})`}
                        </button>
                        {book.status !== 'finished' && (
                          <button
                            type="button"
                            onClick={() => setSelectedBookId(book.id)}
                            className="font-bold text-[#8A5D20]"
                          >
                            Loghează pagini ↑
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Chapter Notes & Favorite Quotes Drawer */}
                  {isExpanded && (
                    <div className="mt-3 space-y-2.5 border-t border-[#E3D8C2] pt-3">
                      {/* Add Chapter Note */}
                      <div className="space-y-1.5 rounded-xl bg-[#EFE7D6] p-2.5">
                        <div className="text-[10px] font-bold uppercase text-[#5C4E42]">Adaugă Notiță de Capitol</div>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={chapterLabel}
                            onChange={(e) => setChapterLabel(e.target.value)}
                            placeholder="Cap. 4"
                            className="w-20 rounded-lg border border-[#D4C4A6] bg-white px-2 py-1 text-xs"
                          />
                          <input
                            type="text"
                            value={chapterText}
                            onChange={(e) => setChapterText(e.target.value)}
                            placeholder="Ideea principală a capitolului..."
                            className="flex-1 rounded-lg border border-[#D4C4A6] bg-white px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              addBookChapterNote(book.id, chapterLabel, chapterText);
                              setChapterLabel('');
                              setChapterText('');
                            }}
                            className="rounded-lg bg-[#446072] px-2.5 py-1 text-xs font-bold text-white"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Add Favorite Quote */}
                      <div className="space-y-1.5 rounded-xl bg-[#EFE7D6] p-2.5">
                        <div className="text-[10px] font-bold uppercase text-[#5C4E42]">Salvează Citat Favorit</div>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={quoteText}
                            onChange={(e) => setQuoteText(e.target.value)}
                            placeholder="„Citatul care te-a marcat...”"
                            className="flex-1 rounded-lg border border-[#D4C4A6] bg-white px-2 py-1 text-xs"
                          />
                          <input
                            type="number"
                            value={quotePage}
                            onChange={(e) => setQuotePage(e.target.value)}
                            placeholder="pag."
                            className="w-14 rounded-lg border border-[#D4C4A6] bg-white px-2 py-1 text-xs tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              addBookQuote(book.id, quoteText, quotePage ? Number(quotePage) : undefined);
                              setQuoteText('');
                              setQuotePage('');
                            }}
                            className="rounded-lg bg-[#A97A38] px-2.5 py-1 text-xs font-bold text-white"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {(book.chapterNotes || []).map((cn) => (
                        <div key={cn.id} className="rounded-lg bg-white/80 px-2.5 py-1.5 text-xs">
                          <span className="font-bold text-[#446072]">{cn.chapter}:</span> {cn.text}
                        </div>
                      ))}
                      {(book.quotes || []).map((qt) => (
                        <div key={qt.id} className="flex items-start justify-between gap-2 rounded-lg bg-[#F7EDD8] px-2.5 py-1.5 text-xs italic text-[#4A3820]">
                          <span>
                            „{qt.text}” {qt.page ? `(p. ${qt.page})` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteBookQuote(book.id, qt.id)}
                            className="text-[#9C8B7A] hover:text-[#9A3A29]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SEARCHABLE QUOTES & CHAPTER NOTES VAULT */}
      {tab === 'quotes' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8A7A68]" />
            <input
              type="text"
              value={quoteSearch}
              onChange={(e) => setQuoteSearch(e.target.value)}
              placeholder="Caută în toate citatele și notițele tale pe capitole..."
              className="w-full rounded-xl border border-[#D4C4A6] bg-[#FAF6EC] py-2 pl-8 pr-3 text-xs text-[#2C241E]"
            />
          </div>
          {allQuotesAndNotes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CDBEA3] bg-[#FAF6EC] p-5 text-center text-xs text-[#6B5B4D]">
              <Quote className="mx-auto h-5 w-5 text-[#9E6E3B]" />
              <div className="mt-1.5">
                Deschide <strong>Capitole & Citate</strong> pe orice carte din tab-ul <strong>Goodreads</strong> ca să
                salvezi citate favorite și notițe căutabile!
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {allQuotesAndNotes.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3 text-xs ${
                    item.kind === 'citat'
                      ? 'border-[#D9BE8F] bg-[#FBF2DC]'
                      : 'border-[#D8CAB0] bg-[#FAF6EC]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#7A5B2C]">
                    <span>
                      {item.bookTitle} · {item.header}
                    </span>
                    <span>{item.date}</span>
                  </div>
                  <p className={`mt-1 leading-relaxed text-[#2C241E] ${item.kind === 'citat' ? 'italic' : ''}`}>
                    {item.kind === 'citat' ? `„${item.text}”` : item.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'log' && (
        <div className="space-y-2">
          {state.readingSessions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CDBEA3] bg-[#FAF6EC] p-6 text-center text-xs text-[#6B5B4D]">
              Încă nu ai înregistrat o sesiune de citit. Înregistrează chiar 15 minute diseară din „Cum să nu mori” sau
              orice carte din bibliotecă!
            </div>
          ) : (
            state.readingSessions.map((s) => (
              <div key={s.id} className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#2C241E]">
                  <span>{s.bookTitle}</span>
                  <span className="rounded-full bg-[#E3ECF0] px-2 py-0.5 text-[#335266] tabular-nums">
                    +{s.pagesRead} pag. · {s.durationMin} min
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#6B5B4D]">{s.date}</div>
                {s.note && <p className="mt-1 text-xs italic text-[#4E4136]">„{s.note}”</p>}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'faculty' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl border border-[#D8CAB0] bg-[#EFE7D6] p-3.5 text-xs leading-relaxed text-[#4C4035]">
            <GraduationCap className="mr-1.5 inline h-4 w-4 text-[#446072]" />
            <strong>Facultatea de Construcții — Principiul 80/20 (12–16h/săpt.):</strong> Prezență la laboratoare și
            proiecte predate la termen, examene luate curat — fără perfecționism care să-ți consume energia de Deep Work.
          </div>

          <form onSubmit={handleAddCourse} className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3">
            <div className="text-xs font-bold text-[#2C241E]">Adaugă materie / laborator în orar</div>
            <input
              type="text"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="ex. Mecanica Construcțiilor — Laborator"
              className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs text-[#2C241E]"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={courseDay}
                onChange={(e) => setCourseDay(Number(e.target.value))}
                className="rounded-xl border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs text-[#2C241E]"
              >
                {[1, 2, 3, 4, 5].map((d) => (
                  <option key={d} value={d}>
                    {DAY_NAMES[d]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={courseSlot}
                onChange={(e) => setCourseSlot(e.target.value)}
                placeholder="10:00–12:00"
                className="rounded-xl border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs text-[#2C241E]"
              />
              <select
                value={courseType}
                onChange={(e) => setCourseType(e.target.value as typeof courseType)}
                className="rounded-xl border border-[#D4C4A6] bg-white px-2 py-1.5 text-xs text-[#2C241E]"
              >
                <option value="laborator">Laborator</option>
                <option value="curs">Curs</option>
                <option value="proiect">Proiect</option>
                <option value="examen">Examen</option>
              </select>
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#446072] py-2 text-xs font-bold text-white">
              Adaugă în Orar
            </button>
          </form>

          <div className="space-y-2">
            {state.facultyCourses.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-3"
              >
                <div>
                  <div className="text-xs font-bold text-[#2C241E]">{c.name}</div>
                  <div className="mt-0.5 text-[11px] text-[#6B5B4D]">
                    {DAY_NAMES[c.dayOfWeek]} · {c.timeSlot} ·{' '}
                    <span className="font-semibold uppercase text-[#446072]">{c.type}</span> ·{' '}
                    <strong>{c.completedSessions} prezențe</strong>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => incrementFacultySession(c.id)}
                    className="rounded-lg bg-[#355E43] px-2.5 py-1.5 text-[11px] font-bold text-white"
                  >
                    +1 Prezență
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFacultyCourse(c.id)}
                    className="rounded-lg p-1.5 text-[#9C8B7A] hover:text-[#9A3A29]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
