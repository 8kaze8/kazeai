# KazeOS v2 — Tasarım Brief'i (Open Design)

> 15 Aralık 2026. Open Design'da yeni proje açıp bu metni ilk mesaj olarak
> yapıştır. Site dili İngilizce, brief Türkçe.

---

## Kim

**Kadir Zeyrek (Kaze)** —
**Creative Technologist & MarTech AI Engineer**
Agentic AI · LLM Agents · MCP | AI pipelines from ad creative to campaign launch

Motto: **"Product Brain, Developer Hands."**

Üç kimlik, sitede üçü de hissedilmeli:

1. **Creative Technologist** — sitenin kendisi kanıt. Görseller, animasyonlar,
   Alba'nın varyasyonları fal.ai ile üretilecek (görsel/video). Site "ben
   kreatif teknoloji yaparım" demez, *gösterir*.
2. **MarTech AI Engineer** — reklam kreatifinden kampanya lansmanına kadar
   uçtan uca: Meta, TikTok, Google Ads API'leri, kreatif DNA, performans
   agent'ları. Platform hakimiyeti vurgulanmalı.
3. **AI Engineer** — agent'lar, MCP server'lar, durable workflow'lar, RAG.
   "AI ile ilgili ne iş olsa yaparız."

## Konsept: KazeOS

Retro-fütüristik bir masaüstü işletim sistemi. CRT ışıltısı, cyan `#25f4f4`,
koyu teal `#102222` zemin, `#152a2a` yüzey. Bu masaüstünde **Alba** yaşıyor:
kendi kafasına göre takılan, kahverengi tekir, beyaz göğüslü, turkuaz
tasmalı bir kedi (Kaze'nin gerçek kedisi — `reference/alba/` görselleri).

Dünya dili: **D&D / RPG** — projeler *quest*, yetenekler *envanter*, kariyer
*timeline archives*, sayfa geçişlerinde **D20 zar**. İnce **LOTR**
göndermeleri (kopya değil, espri): "speak friend and enter" şifreli klasör,
Mordor'a ilerleyen loading bar, "you shall not pass" 404, ikinci kahvaltı
saati.

## His hedefi

- Giren ilk 3 saniyede gülümsemeli, çıkarken "bunu işe alalım" demeli.
- Bruno Simon portfolyosunun "oynamak isteme" hissi — ama hafif, tam bir 3D
  oyun değil.
- **Generic AI-sitesi estetiği YASAK:** gradient hero, glassmorphism kart
  ızgarası, stok ikonlar, "Hi, I'm X 👋" kalıbı yok.

## Kesin kurallar

1. **Sıfır sürtünme.** Hiçbir içerik oyunun/bulmacanın arkasına kilitlenmez.
   Projeler, hakkımda, CV, iletişim her an **1 tıkla** erişilebilir.
   Oyun ve gizli şeyler *bonus katman*, engel değil. Ziyaretçi "eeh" deyip
   gitmemeli.
2. **Mouse = oyuncak.** İmleç Alba için lazer noktası / yün yumağı olabilir;
   Alba kovalar, pencere kenarına çarpar, ikonları devirir.
3. **Mobilde çalışır.** Dokunma = imleç. Hafif kalır.
4. **Akıcılık.** Şu anki sürümdeki sprite sheet animasyonları (5fps) kaba.
   Hedef yumuşak, yaylı, fizikli hareket.

## Gerçek içerik (lorem ipsum kullanma)

**Şu an:** AI Automation Developer @ NativeMinds (kitUP — 37M+ kullanıcı),
Aralık 2025'ten beri. Şirket içi kreatif fabrika ve büyüme platformu:

- **AI creative pipelines** — brief'ten bitmiş video ve statik reklama;
  marka kuralları ve uyumluluk içinde. 7/24 çalışan durable workflow'lar
  (crash-safe, resumable). 13 pipeline'ı kendisi yazdı.
- **Creative DNA** — 14 katmanlı, 565 etiketli taksonomi; Gemini ile
  50K+ kreatif üzerinde 1.42M etiket, video başına ~$0.07.
- **MCP ile şirket bilgi tabanı** — tasarımcılar ve UA ekibi sohbetten
  çıkmadan reklam üretiyor, yüklüyor, analiz ediyor, yayınlıyor.
  Ayda ~90K agent çağrısı. 5 MCP server (fal.ai, Gemini, ElevenLabs,
  MiniMax, Pixabay).
- **Performance agents** — kampanya verisini okuyup kazananları ve
  yorgunluğu yakalıyor. Pipeline hata oranı %5.7 → %1.8.
- Dashboard 9s → 0.7s; gecelik triage agent'ı 218 olayı 16 işe indirdi.
- 25+ production n8n workflow, 450+ node.

**Önce:** AI Product Manager @ OBK Automation (2025) — 11 AI otomasyon
projesi; LeanBot (çoklu agent e-ticaret destek, yanıt süresi 12 saat →
3 saniye). Co-Founder & TPM @ TradeWizz (2021–2025, Amazon satıcıları için
SaaS). Co-Founder @ Albatros Caravan. Project Director @ ADABTE.

**Projeler:** Mimario (bina yönetmeliği RAG asistanı), Social Media Agent
(Telegram'dan yönetilen çoklu agent içerik sistemi), Medi AI (48 saatlik
Google ideathon).

**Sahne:** n8n × fal Meetup İzmir konuşmacısı (Ekim 2026, 134 kayıt);
İzmir'deki ilk resmi n8n workshop'unda "Storyboard to Video" (Mayıs 2026).

**Ton örneği (LinkedIn'den):** "I've taught agents to write ads, read
dashboards and launch campaigns. Writing this About section, I did myself.
Mostly."

## İstenen çıktı

**3 farklı yön, her biri tıklanabilir/oynanabilir prototip:**

1. **"Alba ile oyna"** — masaüstü sakin; imleç Alba'nın oyuncağı, ilk an
   saf keyif.
2. **"Keşif & loot"** — D&D masaüstü; zar, gizli klasörler, keşfettikçe
   açılan quest ödülleri (metrikler = loot).
3. **"Karışık"** — sakin başlar, etkileşim arttıkça dünya açılır.

Her yön için: ilk ekran (masaüstü), bir proje/quest detayı, Alba'nın en az
bir etkileşimi, ve mobil görünüm.

Teknoloji serbest ama hafif olsun; adaylar: DOM + Motion/GSAP, Alba için
Rive (skeletal + state machine), oyuncak fiziği için matter-js. three.js
yalnızca gerçekten gerekçeliyse.

## Tam kapsam (v2'de her ekran yeniden tasarlanacak)

Mevcut sitedeki tüm ekranlar (`app/` taraması, 15 Aralık 2026):

| Ekran | Rota | Oyun içi |
|---|---|---|
| Masaüstü | `/` | Desktop — ikonlar, terminal, taskbar, Alba, mama kabı |
| Yetenekler | `/skills` | Inventory |
| Projeler | `/projects` | Quest Log |
| Hakkımda | `/about` | — |
| Blog listesi | `/research` | Research Lab |
| Blog yazısı | `/research/[id]` | Research Detail |
| Kariyer | `/timeline` | Timeline Archives |
| İletişim | `/contact` | Comms Link |
| 404 | `not-found` | "You shall not pass" |
| Admin | `admin.kazeai.dev` | login + dashboard + 4 CRUD (quests, inventory, experiences, blog) |

Ortak parçalar: D20 zar geçişi, Alba companion (7 state + yemek), taskbar,
terminal penceresi, header/status bar (HYDRO/MEM/CPU), hydroponic widget.

Öncelik: public ekranlar > ortak parçalar > admin (admin sade kalabilir
ama aynı dili konuşmalı).

## Tur 1 geri bildirimi (Kaze, 15 Aralık 2026)

- **Temel: Yön 1 "Play with Alba".** Çok sevildi.
- **Mama verme** geri gelsin (eski sitedeki gibi: kap dolar, Alba yürür, yer, mırlar).
- **Yön 2'den loot mantığı** kalsın. D20 atınca **crit success (20)** ve
  **crit failure (1)** olsun — fail komik bir "hata" versin.
- **Yön 3'ten "wake the world"** ilerleyen açılma seçenekleri kalsın.
- **Quest pencerelerinin içi** çok sevildi → daha uzun olsun, daha çok
  etkileşim (tıklayınca tag'leniyor vb.), artırılabilir.
- **Terminal** kalsın: basit komutlar + easter egg'ler (`hack`, `matrix` …).
- **Pencere sekmeleri** daha güzel olabilir.
- **Creative Technologist'i kanıtlayan** bir şey eklensin.
- Mobil hataları: yatay taşma, alt barda Contact eksik, Alba metin üstüne
  biniyor.
- İstenen: **2 varyasyon** — A) "birleştir, yormadan", B) "go wild".
- **Terminal sanatı şovu** (Kaze, ek istek): klasik terminal sanatları —
  `neofetch` (ASCII Alba logolu), `albasay` (cowsay), `sl` (tren), `donut`
  (dönen ASCII donut), `cmatrix`, `fire`, `pipes`, `figlet`, `lolcat`,
  `fortune`, `aquarium`, `nyan` vb.
- `hackkaze`: sahte hacking sekansı → dummy şifre (ör. `second_breakfast`) → ACCESS GRANTED → Alba twist "you can hire him" + "Root Access Badge" loot; nat 1 şansı.
- `love`: Zehra (Kaze'nin eşi; **7 Kasım 2026'da evlendiler, Zehra mimar**). Ton: cool, abartısız. Kod (`new Architect("Zehra")`, `kaze.marry(zehra, "2026-11-07")`) → kalp **mimari blueprint** olarak çizilir (ölçü çizgileri ∞, antet: ARCHITECT Zehra / ENGINEER Kaze / REV forever) + canlı `uptime: N days together`. İsim/tarih/meslek dışında detay yok.
- **Slash komutları:** `/` ile Claude Code tarzı komut paleti, kategoriler (core/art/play/secrets), gizli komutlar palette görünmez.

## Karar (15 Aralık 2026): **B — wild** seçildi. Sıradaki: blog (Research Lab) tasarımı wild içinde.
- **Mordor progress bar** her yerde (Kaze): yeniden kullanılabilir bileşen → Ad Forge/pipeline demoları, hackkaze, blog okuma ilerlemesi ("X min left to Mordor", bitince Scholar loot), yükleme, terminal `walk`.

## Mimari kararlar (16 Aralık 2026) — ayrıntı: ~/.claude/plans/encapsulated-watching-star.md
- **İçerik:** hepsi Supabase'de, admin'den düzenlenebilir. Demo içi mantık kodda; demo metinleri `demo_content` jsonb (zod).
- **Diller:** TR + EN (genişletilebilir). next-intl 4.17 + `next/root-params`. **EN ana, ikisi önekli** (`/en`, `/tr`), `/` dil algılayıp 307. Çeviri tabloları (`*_translations`), dil başına ayrı yayın.
- **SEO:** entegrai-landing desenleri (tek fonksiyondan canonical+hreflang, `pageMeta`, `@graph` JSON-LD, içerik tarihli sitemap, preview'da noindex, IndexNow, llms.txt yok) + claude-seo `/seo audit` her preview'da.
- **İlerleme kaydı:** localStorage (sıfırlama düğmesiyle).
- **DB:** doğrudan canlı (staging yok), önce yedek.
- **Süreç:** portfolyo ölçeğinde — CI/pgTAP/Lighthouse CI yok; lokal tsc/eslint/build + birkaç Vitest + CDP scriptleri.
