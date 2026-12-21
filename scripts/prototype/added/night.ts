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
    summary: "Dozens of jobs that work while everyone sleeps.",
    headlineMetric: "Dozens of jobs on the night shift",
    bodyMd:
      "Most of the system runs with nobody watching. Dozens of scheduled jobs tag new creatives, keep the spend ledger, raise the alarm when a bill jumps and make alternatives for the winners. At night, a triage agent reads the day’s errors and opens the fixes as pull requests.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "Nightly triage",
          detail:
            "An agent reads the day’s errors, groups them, and opens the fixes as pull requests. Most errors now get a fix PR before anyone wakes up.",
        },
        {
          term: "Own error tracking",
          detail:
            "Every error is caught by our own tracking and grouped by signature, so one bug is one issue, not a thousand.",
        },
        {
          term: "Nightly",
          detail: "The DNA auto-tag runs over the day’s new creatives.",
        },
        {
          term: "Every hour",
          detail: "The spend ledger is written, call by call.",
        },
        {
          term: "5 and 15 min",
          detail: "How often the spike alarm checks the providers’ balances.",
        },
        {
          term: "Every 2 hours",
          detail: "An agent makes alternatives for the winning creatives.",
        },
      ],
    },
    builtWith: null,
    seoTitle: null,
    seoDescription:
      "The Night Watch: dozens of scheduled jobs that run a marketing system overnight, and a triage agent that turns errors into fix PRs.",
    demoContent: {
      heading: "One night on the watch",
      text: "Five of the scheduled jobs, on a single night. Let it run, or drag the clock.",
      lanes: {
        autotag: { name: "DNA auto-tag", cadence: "nightly" },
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
          "Most errors now get a fix PR before anyone wakes up.",
          "Every error is caught and grouped by signature.",
          "Every new creative is tagged. Every call lands in the ledger.",
          "Winners get alternatives every two hours.",
          "Dozens of scheduled jobs. Five of them are on this page.",
        ],
      },
      note: "Cadences are real; the hourly jobs sit on the hour for the picture. Tonight’s errors and PRs are made up.",
    },
  },
  tr: {
    slug: "night-watch",
    name: "The Night Watch",
    location: "NativeMinds. Kendi kendine çalışan agent'lar",
    summary: "Herkes uyurken çalışan onlarca iş.",
    headlineMetric: "Gece vardiyasında onlarca iş",
    bodyMd:
      "Sistemin çoğu kimse bakmazken çalışıyor. Onlarca zamanlanmış iş yeni kreatifleri etiketliyor, harcama defterini tutuyor, bir fatura sıçrayınca alarm veriyor ve kazanan reklamlara alternatif üretiyor. Gece de bir triage agent'ı günün hatalarını okuyup düzeltmeleri pull request olarak açıyor.",
    facts: {
      heading: "Kayıtlarda",
      items: [
        {
          term: "Gece triage'ı",
          detail:
            "Bir agent günün hatalarını okuyor, grupluyor ve düzeltmeleri pull request olarak açıyor. Hataların çoğu artık kimse uyanmadan bir düzeltme PR'ı alıyor.",
        },
        {
          term: "Kendi hata takibimiz",
          detail:
            "Her hata kendi takip sistemimize düşüyor ve imzasına göre gruplanıyor; tek bug tek kayıt oluyor, bin değil.",
        },
        {
          term: "Her gece",
          detail:
            "DNA etiketlemesi günün yeni kreatiflerinin üstünden geçiyor.",
        },
        {
          term: "Saatte bir",
          detail: "Harcama defteri çağrı çağrı yazılıyor.",
        },
        {
          term: "5 ve 15 dk",
          detail: "Sıçrama alarmının sağlayıcı bakiyelerine bakma aralıkları.",
        },
        {
          term: "İki saatte bir",
          detail: "Bir agent kazanan kreatifler için alternatif üretiyor.",
        },
      ],
    },
    builtWith: null,
    seoTitle: null,
    seoDescription:
      "The Night Watch: bir pazarlama sistemini gece boyunca yürüten onlarca zamanlanmış iş ve hataları düzeltme PR'ına çeviren bir triage agent'ı.",
    demoContent: {
      heading: "Bir gecelik nöbet",
      text: "Zamanlanmış işlerden beşi, tek bir gecede. İstersen akıp gitsin, istersen saati kendin sürükle.",
      lanes: {
        autotag: { name: "DNA etiketleme", cadence: "her gece" },
        ledger: { name: "Harcama defteri", cadence: "saatte bir" },
        alarm: { name: "Sıçrama alarmı", cadence: "5 ve 15 dakikada bir" },
        alts: { name: "Alternatif agent'ı", cadence: "iki saatte bir" },
        verdict: { name: "Karar motoru", cadence: "altı saatte bir" },
        errors: { name: "Hatalar", cadence: "geldikçe" },
      },
      runs: "{n} run",
      errorCount: "şimdiye kadar {n}",
      triage: {
        heading: "Triage agent'ı",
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
        pr: "{time} Triage “{sig}” hatalarını topladı ve düzeltme PR'ı açtı.",
        morning: "07:00. {prs} düzeltme PR'ı review bekliyor.",
      },
      morning: {
        heading: "07:00. Günaydın.",
        tonight:
          "Bu gece, örnek olarak: {errors} hata, {sigs} imza, {prs} düzeltme PR'ı.",
        recordHeading: "Kayıtlarda",
        record: [
          "Hataların çoğu artık kimse uyanmadan bir düzeltme PR'ı alıyor.",
          "Her hata yakalanıyor ve imzasına göre gruplanıyor.",
          "Her yeni kreatif etiketleniyor. Her çağrı deftere düşüyor.",
          "Kazananlara iki saatte bir alternatif üretiliyor.",
          "Onlarca zamanlanmış iş. Beşi bu sayfada.",
        ],
      },
      note: "Aralıklar gerçek; saatlik işler resim için saat başına yerleştirildi. Bu gecenin hataları ve PR'ları uydurma.",
    },
  },
  loot: [
    {
      key: "l14",
      tier: "rare",
      icon: "night",
      en: {
        name: "Lantern of the Night Shift",
        value: "Errors read overnight, fixes waiting by morning",
      },
      tr: {
        name: "Gece Vardiyasının Feneri",
        value: "Gece okunan hatalar, sabaha hazır düzeltmeler",
      },
    },
  ],
};
