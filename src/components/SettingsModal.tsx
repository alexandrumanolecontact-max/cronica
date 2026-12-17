import React, { useEffect, useMemo, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Database,
  Download,
  Eye,
  HardDrive,
  Layers,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { useCronica } from '../context/CronicaContext';
import { ALL_SYNC_TABLES } from '../lib/outboxSync';
import { exportStateAsJsonFile, parseImportedJsonFile } from '../lib/storage';
import type { AtmosphereMode, SeasonMode } from '../types/cronica';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const {
    state,
    todayISO,
    updateProfile,
    updateWorkoutProgramState,
    replaceFullState,
    cloudUser,
    cloudConfigured,
    syncStatus,
    syncError,
    outboxStats,
    photoStats,
    refreshDiagnostics,
    signInCloud,
    signUpCloud,
    signOutCloud,
    syncNow,
  } = useCronica();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      refreshDiagnostics();
    }
  }, [open, refreshDiagnostics]);

  const jsonStateKb = useMemo(() => {
    if (!open) return 0;
    try {
      return Number((new Blob([JSON.stringify(state)]).size / 1024).toFixed(1));
    } catch {
      return 0;
    }
  }, [open, state]);

  if (!open) return null;

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await parseImportedJsonFile(file);
      replaceFullState(result.state);
      if (result.changed) {
        const extra =
          result.extractedPhotos > 0
            ? ` + ${result.extractedPhotos} poze mutate în cache binar (fără Base64)`
            : '';
        setImportMsg(
          `Backup restaurat & migrat automat (v${result.migratedFrom} → v${result.state.schemaVersion}${extra})!`
        );
      } else {
        setImportMsg('Backup v4 restaurat cu succes!');
      }
      refreshDiagnostics();
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : 'Eroare la import.');
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    const err = await signInCloud(email, password);
    setAuthMsg(err ? `Eroare: ${err}` : 'Autentificat cu succes! Sync granular v4 este activ.');
  };

  const handleSignUp = async () => {
    setAuthMsg(null);
    const err = await signUpCloud(email, password);
    setAuthMsg(err ? `Eroare: ${err}` : 'Cont creat! Verifică emailul sau conectează-te.');
  };

  const photoMb = (photoStats.totalBytes / (1024 * 1024)).toFixed(2);
  const lastSyncLabel = outboxStats.lastSyncAt
    ? new Date(outboxStats.lastSyncAt).toLocaleString('ro-RO', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Niciodată (mod local)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
      <div className="parchment-surface flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border-2 border-[#C8AE82] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-[#2A211A] px-5 py-3.5 text-[#F6ECE0]">
          <div>
            <h2 className="font-display text-base font-bold text-[#FFF5E2]">Setări & Baza de Date</h2>
            <p className="text-[11px] text-[#CBB89E]">
              Personalizează cetatea, atmosfera și arhitectura pe viață (v{state.schemaVersion})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
            aria-label="Închide setările"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="cronica-scroll flex-1 space-y-4 overflow-y-auto p-4">
          {/* 1. Identity & Challenge Setup */}
          <section className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
              Identitatea Orașului Tău
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-semibold text-[#5C4E42]">Numele Orașului</span>
                <input
                  type="text"
                  value={state.profile.cityName}
                  onChange={(e) => updateProfile({ cityName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-bold text-[#2C241E]"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#5C4E42]">Numele Tău</span>
                <input
                  type="text"
                  value={state.profile.displayName}
                  onChange={(e) => updateProfile({ displayName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-bold text-[#2C241E]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-semibold text-[#5C4E42]">Start Challenge 30 Zile</span>
                <div className="mt-1 flex gap-1">
                  <input
                    type="date"
                    value={state.profile.challengeStartDate}
                    onChange={(e) => updateProfile({ challengeStartDate: e.target.value })}
                    className="w-full rounded-xl border border-[#D4C4A6] bg-white px-2.5 py-2 text-xs font-bold text-[#2C241E] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => updateProfile({ challengeStartDate: todayISO })}
                    className="shrink-0 rounded-xl bg-[#355E43] px-2.5 text-[10px] font-bold text-white"
                  >
                    Azi
                  </button>
                </div>
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#5C4E42]">Țintă Fond Mobilă Casă (RON)</span>
                <input
                  type="number"
                  step={1000}
                  value={state.profile.houseFundGoalRon}
                  onChange={(e) => updateProfile({ houseFundGoalRon: Number(e.target.value) || 50000 })}
                  className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-bold text-[#2C241E] tabular-nums"
                />
              </label>
            </div>

            {/* Editable Home Gym Bar & Dumbbell Handle Weights (exact Plate Calculator & Tonnage) */}
            <div className="grid grid-cols-2 gap-2.5 border-t border-[#E6DAC4] pt-2.5">
              <label className="block">
                <span className="text-[11px] font-semibold text-[#5C4E42]">Bară ganteră goală (kg)</span>
                <input
                  type="number"
                  min={0}
                  max={10}
                  step={0.5}
                  value={state.profile.workoutProgramState?.dumbbellHandleKg ?? 1.5}
                  onChange={(e) =>
                    updateWorkoutProgramState({
                      dumbbellHandleKg: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-bold text-[#2C241E] tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-[#5C4E42]">Bară în Z goală (kg)</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.5}
                  value={state.profile.workoutProgramState?.ezBarKg ?? 5.5}
                  onChange={(e) =>
                    updateWorkoutProgramState({
                      ezBarKg: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs font-bold text-[#2C241E] tabular-nums"
                />
              </label>
            </div>
          </section>

          {/* 2. Atmosphere & Future Capital Vision Preview */}
          <section className="space-y-3 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <div>
              <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
                <Sun className="h-3.5 w-3.5 text-[#B57F2E]" /> Atmosfera Văii (Sincronizat Iași)
              </h3>
              <div className="mt-2 grid grid-cols-5 gap-1">
                {(
                  [
                    { id: 'auto', label: 'Auto Iași' },
                    { id: 'dawn', label: 'Răsărit' },
                    { id: 'day', label: 'Zi' },
                    { id: 'golden', label: 'Apus' },
                    { id: 'night', label: 'Noapte' },
                  ] as { id: AtmosphereMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateProfile({ atmosphereMode: m.id })}
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                      state.profile.atmosphereMode === m.id
                        ? 'bg-[#2C241E] text-[#F6ECE0]'
                        : 'bg-[#EFE7D6] text-[#5C4E42] hover:bg-[#E2D4BA]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E6DAC4] pt-2.5">
              <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
                <Snowflake className="h-3.5 w-3.5 text-[#4A7C9B]" /> Anotimpul Văii (4 Anotimpuri Reale)
              </h3>
              <div className="mt-2 grid grid-cols-5 gap-1">
                {(
                  [
                    { id: 'auto', label: 'Auto' },
                    { id: 'spring', label: 'Primăvară' },
                    { id: 'summer', label: 'Vară' },
                    { id: 'autumn', label: 'Toamnă' },
                    { id: 'winter', label: 'Iarnă' },
                  ] as { id: SeasonMode; label: string }[]
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => updateProfile({ seasonMode: s.id })}
                    className={`rounded-lg py-1.5 text-[10px] font-bold transition ${
                      state.profile.seasonMode === s.id
                        ? 'bg-[#355E43] text-[#F6ECE0]'
                        : 'bg-[#EFE7D6] text-[#5C4E42] hover:bg-[#E2D4BA]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E6DAC4] pt-2.5">
              <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
                <Eye className="h-3.5 w-3.5 text-[#446072]" /> Viziune Viitor (Previzualizare Harta)
              </h3>
              <p className="mt-0.5 text-[11px] text-[#6B5B4D]">
                Trage cu ochiul cum va arăta orașul tău peste 3 luni sau 1 an — fără să modifici datele tale reale!
              </p>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {[
                  { val: null as null | 1 | 2 | 3, label: 'Real (Al Tău)' },
                  { val: 1 as const, label: 'Coliba (T1)' },
                  { val: 2 as const, label: 'Satul (T2)' },
                  { val: 3 as const, label: 'Capitala (T3)' },
                ].map((opt) => (
                  <button
                    key={String(opt.val)}
                    type="button"
                    onClick={() => updateProfile({ previewTierOverride: opt.val })}
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                      state.profile.previewTierOverride === opt.val
                        ? 'bg-[#A97A38] text-white'
                        : 'bg-[#EFE7D6] text-[#5C4E42] hover:bg-[#E2D4BA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#4E4136]">
                <input
                  type="checkbox"
                  checked={Boolean(state.profile.previewAllDistricts)}
                  onChange={(e) => updateProfile({ previewAllDistricts: e.target.checked })}
                  className="h-4 w-4 accent-[#A97A38]"
                />
                Ridică temporar ceața de pe toate cele 4 Districte (Previzualizare)
              </label>
            </div>
          </section>

          {/* 3. v4.0 Lifetime Architecture & DB Health Diagnostics */}
          <section className="space-y-2.5 rounded-2xl border border-[#C6B698] bg-[#EFE7D6] p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#2C241E]">
                <Database className="h-4 w-4 text-[#355E43]" /> Sănătatea Bazei de Date (v{state.schemaVersion})
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCECE0] px-2 py-0.5 text-[10px] font-bold text-[#244D32]">
                <ShieldCheck className="h-3 w-3" /> Schema v{state.schemaVersion}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#6B5B4D]">
                  <Layers className="h-3 w-3 text-[#446072]" /> Outbox
                </div>
                <div className="mt-0.5 font-display text-base font-bold text-[#2C241E] tabular-nums">
                  {outboxStats.pendingCount}
                </div>
                <div className="text-[10px] text-[#6B5B4D]">rânduri în coadă</div>
              </div>

              <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#6B5B4D]">
                  <HardDrive className="h-3 w-3 text-[#9E6E3B]" /> Poze Blob
                </div>
                <div className="mt-0.5 font-display text-base font-bold text-[#2C241E] tabular-nums">
                  {photoStats.count}
                </div>
                <div className="text-[10px] text-[#6B5B4D] tabular-nums">
                  {photoMb} MB binar
                </div>
              </div>

              <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5">
                <div className="text-[10px] font-bold uppercase text-[#6B5B4D]">State JSON</div>
                <div className="mt-0.5 font-display text-base font-bold text-[#355E43] tabular-nums">
                  {jsonStateKb} KB
                </div>
                <div className="text-[10px] text-[#6B5B4D]">0% Base64 bloat</div>
              </div>
            </div>

            <div className="space-y-1 rounded-xl bg-[#FAF6EC] p-2.5 text-[11px] text-[#4E4136]">
              <div>
                <strong>Sync Granular pe Rând:</strong> {ALL_SYNC_TABLES.length} tabele SQL normalizate +{' '}
                <strong className="tabular-nums">{(state.activityEvents || []).length}</strong> evenimente raw în{' '}
                <code>activity_events</code> (bifele de pe telefon NU sunt suprascrise de laptop).
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5 text-[10px] text-[#6B5B4D]">
                <span>Ultimul sync cloud: {lastSyncLabel}</span>
                {photoStats.pendingUpload > 0 && (
                  <span className="font-bold text-[#9E6E3B]">
                    {photoStats.pendingUpload} poze așteaptă upload Storage
                  </span>
                )}
              </div>
            </div>

            {state.migrationHistory && state.migrationHistory.length > 0 && (
              <div className="rounded-xl border border-[#D8CAB0] bg-[#FAF6EC] p-2.5 text-[10px] text-[#5C4E42]">
                <div className="font-bold uppercase text-[#3E3228]">Istoric Migrări Automate</div>
                {state.migrationHistory.slice(-3).map((m, idx) => (
                  <div key={idx} className="mt-1 flex items-center justify-between gap-2 tabular-nums">
                    <span className="truncate">
                      v{m.from} → v{m.to} · {m.note || 'Upgrade schemă'}
                    </span>
                    <span className="shrink-0 text-[#8A7A68]">{m.at.slice(0, 10)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Supabase Cloud Sync (Lifetime Free DB) */}
          <section className="space-y-2.5 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
                {cloudUser ? (
                  <Cloud className="h-4 w-4 text-[#355E43]" />
                ) : (
                  <CloudOff className="h-4 w-4 text-[#8A7A68]" />
                )}
                Sincronizare Supabase Cloud
              </h3>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  syncStatus === 'synced'
                    ? 'bg-[#DCECE0] text-[#285236]'
                    : syncStatus === 'error'
                      ? 'bg-[#F5DFDC] text-[#8E3529]'
                      : 'bg-[#EFE7D6] text-[#6B5B4D]'
                }`}
              >
                {syncStatus === 'synced'
                  ? 'Sincronizat ✓'
                  : syncStatus === 'syncing'
                    ? 'Se sincronizează...'
                    : syncStatus === 'error'
                      ? 'Eroare Sync'
                      : 'Mod Local (IndexedDB)'}
              </span>
            </div>

            {!cloudConfigured ? (
              <div className="rounded-xl bg-[#EFE7D6] p-3 text-xs leading-relaxed text-[#4E4136]">
                Aplicația rulează perfect acum în <strong>Modul Local (IndexedDB v2 + Outbox)</strong>. Când o urci pe
                Render și vrei sync granular pe viață între telefon și PC:
                <ol className="mt-1.5 list-decimal space-y-0.5 pl-4 text-[11px]">
                  <li>Creează un proiect gratuit pe <strong>supabase.com</strong>.</li>
                  <li>
                    Rulează fișierul <code>supabase/schema.sql</code> (v10 — 20 tabele + 260 sesiuni + rotulă tenis +
                    bucket <code>cronica-photos</code>) în SQL Editor.
                  </li>
                  <li>
                    Adaugă <code>VITE_SUPABASE_URL</code> și <code>VITE_SUPABASE_ANON_KEY</code> în Render Environment
                    Variables.
                  </li>
                </ol>
              </div>
            ) : cloudUser ? (
              <div className="space-y-2 rounded-xl bg-[#E8F0E6] p-3 text-xs">
                <div className="font-bold text-[#254731]">Conectat ca: {cloudUser.email}</div>
                {(syncError || outboxStats.lastError) && (
                  <div className="text-[#8E3529]">{syncError || outboxStats.lastError}</div>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={syncNow}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#355E43] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Sincronizează acum
                  </button>
                  <button
                    type="button"
                    onClick={signOutCloud}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C6B698] bg-white px-3 py-1.5 text-xs font-semibold text-[#5C4E42]"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Deconectare
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSignIn} className="space-y-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email cont personal Supabase"
                  className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Parolă"
                  className="w-full rounded-xl border border-[#D4C4A6] bg-white px-3 py-2 text-xs"
                />
                {authMsg && <div className="text-xs font-semibold text-[#5C4E42]">{authMsg}</div>}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-[#355E43] py-2 text-xs font-bold text-white"
                  >
                    Autentificare
                  </button>
                  <button
                    type="button"
                    onClick={handleSignUp}
                    className="flex-1 rounded-xl bg-[#EFE7D6] py-2 text-xs font-bold text-[#2C241E]"
                  >
                    Creează Cont
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* 5. Lifetime Data Backup & Restore (JSON) */}
          <section className="space-y-2 rounded-2xl border border-[#D8CAB0] bg-[#FAF6EC] p-3.5">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#5C4E42]">
              Backup & Suveranitatea Datelor (JSON)
            </h3>
            <p className="text-[11px] text-[#6B5B4D]">
              Datele tale îți aparțin 100%. Backup-ul JSON conține schema v{state.schemaVersion} curată (fără bloat
              Base64), iar importul upgradează automat chiar și fișierele vechi din v1–v3!
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => exportStateAsJsonFile(state)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2C241E] px-3 py-2.5 text-xs font-bold text-[#F6ECE0]"
              >
                <Download className="h-4 w-4" /> Exportă Backup JSON
              </button>
              <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C6B698] bg-[#EFE7D6] px-3 py-2.5 text-xs font-bold text-[#2C241E]">
                <Upload className="h-4 w-4" /> Importă Backup
                <input type="file" accept="application/json" className="hidden" onChange={handleImport} />
              </label>
            </div>
            {importMsg && <div className="text-xs font-semibold text-[#355E43]">{importMsg}</div>}
          </section>
        </div>
      </div>
    </div>
  );
};
