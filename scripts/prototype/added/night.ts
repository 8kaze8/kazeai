import type { AddedQuest } from "./types";

export const night: AddedQuest<"night"> = {
  base: {
    key: "night",
    icon: "night",
    accent: "lilac",
    demoKey: "night",
  },
  en: {
    slug: "night-watch",
    name: "The Night Watch",
    location: "NativeMinds. Agents that run themselves",
    summary: "Ninety jobs that work while everyone sleeps.",
    headlineMetric: "90 scheduled jobs",
    bodyMd:
      "Most of the system runs with nobody watching. Ninety scheduled jobs tag new creatives, keep the spend ledger, raise the alarm when a bill jumps and make alternatives for the winners. At night, a triage agent reads the day’s errors and opens the fixes as pull requests.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "379 → 69",
          detail:
            "Errors the nightly triage agent investigated, and the fix PRs it opened. 68 were merged.",
        },
        {
          term: "375K events",
          detail:
            "Caught by our own error tracking and grouped into 4,140 error signatures (May–December 2026).",
        },
        {
          term: "00:10",
          detail: "The nightly DNA auto-tag starts. 94K analyses so far.",
        },
        {
          term: "692K rows",
          detail: "In the spend ledger, written every hour.",
        },
        {
          term: "5 and 15 min",
          detail: "How often the spike alarm checks the providers’ balances.",
        },
        {
          term: "156 alternatives",
          detail:
            "Made for winning creatives by an agent that runs every two hours (922 runs).",
        },
      ],
    },
    builtWith: null,
    seoTitle: null,
    seoDescription:
      "The Night Watch: 90 scheduled jobs that run a marketing system overnight. A triage agent read 379 errors and opened 69 fix PRs.",
    demoContent: {
      heading: "One night on the watch",
      text: "Five of the 90 jobs, on a single night. Let it run, or drag the clock.",
      lanes: {
        autotag: { name: "DNA auto-tag", cadence: "nightly at 00:10" },
        ledger: { name: "Spend ledger", cadence: "every hour" },
        alarm: { name: "Spike alarm", cadence: "every 5 and 15 min" },
        alts: { name: "Alternatives agent", cadence: "every 2 hours" },
        verdict: { name: "Verdict engine", cadence: "every 6 hours" },
        errors: { name: "Errors", cadence: "as they come" },
      },
      runs: "{n} runs",
      errorCount: "{n} so far",
      triage: {
        heading: "Triage agent",
        waiting: "No errors yet. The agent waits.",
        signatures: ["Timeout", "Rate limit", "Empty field"],
        errors: "{n} errors",
        reading: "Reading…",
        pr: "Fix PR opened {time}",
      },
      controls: {
        play: "Let the night run",
        pause: "Pause",
        resume: "Keep going",
        again: "Another night",
        scrub: "Night clock",
      },
      status: {
        dusk: "00:00. The office is empty. The jobs are not.",
        autotag: "{time} DNA auto-tag starts on the day’s new creatives.",
        alts: "{time} The alternatives agent makes variations of the winners.",
        verdict: "{time} The verdict engine re-scores every creative.",
        pr: "{time} Triage grouped the “{sig}” errors and opened a fix PR.",
        morning: "07:00. {prs} fix PRs are waiting for review.",
      },
      morning: {
        heading: "07:00. Good morning.",
        tonight:
          "Tonight, for the picture: {errors} errors, {sigs} signatures, {prs} fix PRs.",
        recordHeading: "On the record",
        record: [
          "379 errors investigated, 69 fix PRs opened, 68 merged.",
          "375K events caught, grouped into 4,140 error signatures.",
          "94K DNA analyses. 692K rows in the spend ledger.",
          "922 alternatives runs, 156 alternatives for the winners.",
          "90 scheduled jobs. Five of them are on this page.",
        ],
      },
      note: "Cadences and totals are real; the hourly jobs sit on the hour for the picture. Tonight’s errors and PRs are made up.",
    },
  },
  tr: {
    slug: "night-watch",
    name: "The Night Watch",
    location: "NativeMinds. Kendi kendine çalışan agent'lar",
    summary: "Herkes uyurken çalışan doksan iş.",
    headlineMetric: "90 zamanlanmış iş",
    bodyMd:
      "Sistemin çoğu kimse bakmazken çalışıyor. Doksan zamanlanmış iş yeni kreatifleri etiketliyor, harcama defterini tutuyor, bir fatura sıçrayınca alarm veriyor ve kazanan reklamlara alternatif üretiyor. Gece de bir triyaj agent'ı günün hatalarını okuyup düzeltmeleri pull request olarak açıyor.",
    facts: {
      heading: "Kayıtlarda",
      items: [
        {
          term: "379 → 69",
          detail:
            "Gece triyaj agent'ının incelediği hata ve açtığı düzeltme PR'ı. 68'i merge edildi.",
        },
        {
          term: "375 bin olay",
          detail:
            "Kendi hata izleme altyapımızın yakaladığı; 4.140 hata imzasında toplandı (Mayıs–Aralık 2026).",
        },
        {
          term: "00:10",
          detail: "Gece DNA etiketlemesi başlar. Şimdiye kadar 94 bin analiz.",
        },
        {
          term: "692 bin satır",
          detail: "Saatte bir yazılan harcama defterinde.",
        },
        {
          term: "5 ve 15 dk",
          detail: "Sıçrama alarmının sağlayıcı bakiyelerine bakma aralıkları.",
        },
        {
          term: "156 alternatif",
          detail:
            "İki saatte bir çalışan bir agent'ın kazanan kreatifler için ürettiği (922 koşu).",
        },
      ],
    },
    builtWith: null,
    seoTitle: null,
    seoDescription:
      "The Night Watch: bir pazarlama sistemini gece boyunca yürüten 90 zamanlanmış iş. Triyaj agent'ı 379 hatayı okudu, 69 düzeltme PR'ı açtı.",
    demoContent: {
      heading: "Bir gecelik nöbet",
      text: "90 işten beşi, tek bir gecede. İstersen akıp gitsin, istersen saati kendin sürükle.",
      lanes: {
        autotag: { name: "DNA etiketleme", cadence: "her gece 00:10" },
        ledger: { name: "Harcama defteri", cadence: "saatte bir" },
        alarm: { name: "Sıçrama alarmı", cadence: "5 ve 15 dakikada bir" },
        alts: { name: "Alternatif agent'ı", cadence: "iki saatte bir" },
        verdict: { name: "Karar motoru", cadence: "altı saatte bir" },
        errors: { name: "Hatalar", cadence: "geldikçe" },
      },
      runs: "{n} koşu",
      errorCount: "şimdiye kadar {n}",
      triage: {
        heading: "Triyaj agent'ı",
        waiting: "Henüz hata yok. Agent bekliyor.",
        signatures: ["Zaman aşımı", "Rate limit", "Boş alan"],
        errors: "{n} hata",
        reading: "Okunuyor…",
        pr: "Düzeltme PR'ı açıldı {time}",
      },
      controls: {
        play: "Gece başlasın",
        pause: "Duraklat",
        resume: "Devam et",
        again: "Bir gece daha",
        scrub: "Gece saati",
      },
      status: {
        dusk: "00:00. Ofis boş, işler değil.",
        autotag: "{time} DNA etiketlemesi günün yeni kreatiflerine başlıyor.",
        alts: "{time} Alternatif agent'ı kazananların varyasyonlarını üretiyor.",
        verdict: "{time} Karar motoru bütün kreatifleri yeniden puanlıyor.",
        pr: "{time} Triyaj “{sig}” hatalarını topladı ve düzeltme PR'ı açtı.",
        morning: "07:00. {prs} düzeltme PR'ı review bekliyor.",
      },
      morning: {
        heading: "07:00. Günaydın.",
        tonight:
          "Bu gece, temsilen: {errors} hata, {sigs} imza, {prs} düzeltme PR'ı.",
        recordHeading: "Kayıtlarda",
        record: [
          "379 hata incelendi, 69 düzeltme PR'ı açıldı, 68'i merge edildi.",
          "375 bin olay yakalandı, 4.140 hata imzasında toplandı.",
          "94 bin DNA analizi. Harcama defterinde 692 bin satır.",
          "922 alternatif koşusu, kazananlar için 156 alternatif.",
          "90 zamanlanmış iş. Beşi bu sayfada.",
        ],
      },
      note: "Aralıklar ve toplamlar gerçek; saatlik işler resim için saat başına yerleştirildi. Bu gecenin hataları ve PR'ları uydurma.",
    },
  },
  loot: [
    {
      key: "l14",
      tier: "rare",
      icon: "night",
      en: {
        name: "Lantern of the Night Shift",
        value: "379 errors read overnight, 69 fix PRs",
      },
      tr: {
        name: "Gece Vardiyasının Feneri",
        value: "Gece okunan 379 hata, 69 düzeltme PR'ı",
      },
    },
  ],
};
