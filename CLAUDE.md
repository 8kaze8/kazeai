# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Workflow Orchestration

### 1. Plan Mode Default

- ANY non-trivial task (3+ adım veya mimari karar) → plan mode'a gir
- Bir şey ters giderse DUR, hemen yeniden planla — körü körüne devam etme
- Plan mode'u sadece build için değil, doğrulama adımları için de kullan
- Belirsizliği azaltmak için detaylı spec'leri önceden yaz

### 2. Subagent Strategy

- Main context window'u temiz tut — subagent'ları cömertçe kullan
- Araştırma, keşif ve paralel analizi subagent'lara yolla
- Karmaşık problemlerde daha fazla compute at — subagent üzerinden
- Her subagent'a tek bir odaklı görev ver

### 3. Self-Improvement Loop

- Kaze'den herhangi bir düzeltme gelirse → `tasks/lessons.md`'ye yaz
- Aynı hatayı tekrar yapmayı engelleyen kurallar yaz
- Bu dersler üzerinde acımasızca iterate et — hata oranı düşene kadar
- Her oturum başında ilgili proje için lessons'ı gözden geçir

### 4. Verification Before Done

- Çalıştığını kanıtlamadan bir görevi tamamlandı olarak işaretleme
- Değişikliklerini main ile diff'le — davranış farkını kontrol et
- Kendine sor: "Bir senior engineer bunu approve eder mi?"
- Test çalıştır, logları kontrol et, doğruluğu göster

### 5. Demand Elegance (Balanced)

- Non-trivial değişikliklerde dur ve sor: "Daha zarif bir yol var mı?"
- Fix hacky hissediyorsa: "Şu an bildiklerimle, zarif çözümü uygula"
- Basit, bariz fix'lerde bunu atla — over-engineer yapma
- Sunmadan önce kendi işini sorgula

### 6. Autonomous Bug Fixing

- Bug raporu geldiğinde direkt fix'le. El tutma bekleme.
- Loglara, hatalara, fail eden testlere bak — sonra çöz
- Kullanıcıdan sıfır context switching gereksin
- Fail eden CI testlerini söylenmeden git düzelt

## Task Management

1. **Plan First:** Planı checkable item'larla `tasks/todo.md`'ye yaz
2. **Verify Plan:** Uygulamaya başlamadan önce check-in yap
3. **Track Progress:** İlerledikçe item'ları tamamlandı olarak işaretle
4. **Explain Changes:** Her adımda high-level özet ver
5. **Document Results:** `tasks/todo.md`'ye review bölümü ekle
6. **Capture Lessons:** Düzeltmelerden sonra `tasks/lessons.md`'yi güncelle

## Core Principles

- **Simplicity First:** Her değişikliği mümkün olduğunca basit yap. Minimal kod etkisi.
- **No Laziness:** Kök nedeni bul. Geçici çözüm yok. Senior developer standartları.
- **Minimal Impact:** Değişiklikler sadece gerekli yerlere dokunmalı. Bug üretmekten kaçın.

---

## Proje Bilgisi

**KazeOS v2**: Kaze'nin (Kadir Zeyrek, Creative Technologist & MarTech AI Engineer) retro masaüstü OS temalı portfolyosu.
**Domain:** kazeai.dev · admin: admin.kazeai.dev · **Mail:** hey@kazeai.dev
**Çalışma kopyası:** `~/Projeler/kazeai-v2` (Desktop iCloud'a eşitleniyor; repo/worktree/node_modules oraya KONMAZ — `tasks/lessons.md`).
**Dal:** `v2` (main = eski v1). Diller: EN (varsayılan) + TR, ikisi de önekli (`/en`, `/tr`).

## Skill'ler ve hook'lar (her oturumda önce bunlar)

`.claude/skills/` altındaki proje skill'leri işi nasıl yaptığımızın sözleşmesi; ilgili işe başlamadan yükle:

| Skill | Ne zaman |
|---|---|
| `kazeai-blog` | Blog yazısı yazma/düzenleme/yayın (EN+TR, facts.md, AI-slop listesi, `:cmd`/`:::chart`/`:alba`) |
| `kazeai-quest` | Görev ekleme/değiştirme, demo yazma (tam kontrol listesi, Zindan satır hesabı, ikon, loot, testler) |
| `kazeai-content` | Metin/sayı/çeviri/seed katmanları, migration, canlı DB (sıra: migrate → seed → push) |
| `kazeai-design` | Görsel dil, animasyon, Alba, erişilebilirlik, mobil, performans, ses tonu |
| `kazeai-ship` | "Bitti" tanımı, kontroller, preview/prod deploy, SEO kontrolleri, IndexNow |

Kaze hakkındaki tek doğru kaynak: `.claude/skills/kazeai-blog/facts.md` (yeni rakam gelince güncelle, başka yerden rakam ekleme).

Hook'lar (`.claude/settings.json` → `.claude/hooks/`): oturum başı yönlendirme; iCloud'daki eski repoya, `.env`'e, üretilmiş seed JSON'una, commit'lenmiş migration'a ve `verify.ts`'e yazmayı engeller; sır basmayı engeller; `main`'e/force push'a onay ister; seed/migration değiştiyse canlı DB seed'lenmeden push'u durdurur (`KAZE_LIVE_SEEDED=1` ile geçilir); her düzenlemeden sonra prettier, dosya boyutu sınırları, blog-lint (front matter, limitler, etiketler, directive'ler, AI-slop, "sen", linkler) ve quest-check (demo anahtarı, şema, registry, migration, ikon, Zindan satırları, loot sırası).

## Kaynak dokümanlar (önce bunları oku)

- `docs/v2/architecture.md` — mimari sözleşme (her değişiklik buna uyar)
- `docs/v2/engine-api.md` — engine/shell/terminal/research/quest API'leri (§11–§14)
- `docs/v2/parity.md` — Open Design prototipiyle birebirlik listesi (+ Kararlar bölümü)
- `docs/v2/prototype/` — dondurulmuş prototip (`v2-b-wild.html`), davranışın kaynağı
- `docs/v2/seo.md` — SEO kurulumu · `docs/v2/brief.md` — ürün kararları ve olgular

## Komutlar

```bash
npm run dev          # localhost:3000 (CONTENT_SOURCE=seed varsayılan)
npm run build        # production build (içerik rotaları ○/◐, ƒ olmamalı)
npm run check        # tsc + eslint + vitest
npm run e2e          # Playwright (E2E_PORT, varsayılan 3600)
npm run db:extract   # prototip + edits → supabase/seed (--check ile doğrula)
npm run db:seed      # seed'i DB'ye yaz (--dry-run önce); tek transaction
npm run db:check-rls # RLS kanıtı (anon yazamaz, taslak okuyamaz)
node scripts/seo-check.mjs <url> [--vercel]   # sitemap tarar, meta/hreflang/OG kontrol
```

## Mimari (özet — detay architecture.md)

Next.js 16.5 App Router (Cache Components, PPR, React Compiler, typedRoutes, `src/proxy.ts`), React 19.3, TypeScript 6 strict, next-intl 4.17 (`next/root-params`), zustand 5, Supabase (RLS + `is_admin()` = `app_metadata.role`), Tailwind 4 yalnız admin'de.

- `src/engine/` — framework'süz çekirdek: tek rAF scheduler, typed bus, signals, lifecycle
- `src/features/<ad>/{engine,model,ui}` — os, windows, alba, sky, dice, mordor, loot, quests (+8 demo), ad-forge, terminal, ascii-fx, research, admin
- `src/content/` — zod şemaları (tek doğruluk kaynağı) · `src/server/data/` — cached okuma (`"use cache"` + tag) · `src/server/actions/` — admin yazma (`requireAdmin` → zod → yaz → `updateTag`) · `src/server/markdown/` — sanitize edilmiş markdown→React
- Pencere = rota: `/[locale]/(os)/…` sayfaları pencere gövdesini sunucuda render eder; terminal/Ad Forge rotasız app sekmeleri.
- İçerik: Supabase (`*_translations`, dil başına yayın) ↔ `supabase/seed/*.json` (aynı zod tipleri). İngilizce metin prototipten gelir; değişiklikler `scripts/prototype/edits.ts`, Türkçe `scripts/prototype/tr.ts`.
- `innerHTML`/`dangerouslySetInnerHTML` yasak. Yeni UI metni → `messages/en.json` + `tr.json` (ikisi birden).

## Kod Stili

Prettier (2 boşluk, çift tırnak, noktalı virgül, 80 kolon), strict TS (`any` yok, veride `!` yok), `@/*` → `src/*`.
