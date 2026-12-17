# Cronica — Orașul Vieții Tale

Aplicație web mobilă (Portrait & Landscape, PWA) care transformă obiceiurile, antrenamentele acasă, nutriția anti-colesterol, lectura, proiectele de venit și amintirile tale într-un oraș medieval alpin viu, pictat în stil european cald.

## Pornire locală

```bash
npm install
npm run dev
```

## Hosting gratuit pe Render (Static Site — zero cold-start)

Proiectul conține deja [`render.yaml`](./render.yaml).
1. Urcă acest folder într-un repository GitHub privat sau public.
2. Intră pe [render.com](https://render.com) → **New +** → **Static Site** (sau **Blueprint** pentru auto-config din `render.yaml`).
3. Setări:
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
   - **Rewrite Rule:** `/*` → `/index.html` (inclus deja în `render.yaml`).

## Baza de date pe viață (Opțional — Supabase Free Tier)

Aplicația funcționează **imediat 100% offline/local** (IndexedDB + Export/Import JSON).
Pentru sincronizare automată pe viață între telefon și laptop + backup cloud:

1. Creează un proiect gratuit pe [supabase.com](https://supabase.com).
2. Deschide **SQL Editor** în Supabase și rulează tot fișierul [`supabase/schema.sql`](./supabase/schema.sql) (creează tabelele, indexurile, Row Level Security strict per utilizator și bucket-ul privat de poze).
3. Din **Project Settings → API**, copiază `Project URL` și `Publishable / anon key`.
4. Adaugă-le în Render → **Environment Variables** (sau local în `.env`):
   - `VITE_SUPABASE_URL=...`
   - `VITE_SUPABASE_ANON_KEY=...`
5. Deschide aplicația → **Setări** → creează contul tău personal și sincronizarea pornește automat.
