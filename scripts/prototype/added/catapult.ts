import type { AddedQuest } from "./types";

export const catapult: AddedQuest<"catapult"> = {
  base: {
    key: "catapult",
    icon: "catapult",
    accent: "coral",
    demoKey: "catapult",
  },
  en: {
    slug: "cadapult",
    name: "The C‘ad’apult",
    location: "NativeMinds. Launch automation for Meta and TikTok",
    summary: "Plan first, launch second. Then the ads fly.",
    headlineMetric: "Tens of thousands of ads, launched",
    bodyMd:
      "Making an ad is half the job. Somebody still has to launch it, in the right account, with the right budget. The Cadapult does that on Meta and TikTok (yes, cadapult: it throws ads). Plan first, launch second: every launch carries a plan, a human approval code and a chain of gates, and anything it can’t verify stops.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "Tens of thousands",
          detail:
            "Of ads launched by the system on Meta and TikTok since May 2026, across thousands of ad sets in many ad accounts.",
        },
        {
          term: "~5 min",
          detail:
            "A campaign, its ad sets and its ads, launched in about five minutes, with a human approving.",
        },
        {
          term: "By chat",
          detail:
            "A launch can start by talking to Claude instead of clicking. The same launch also runs from a screen or on a schedule.",
        },
        {
          term: "Meta + TikTok",
          detail:
            "Creative pinning, tiered budget caps, CBO and cost-cap campaigns, carousel ads.",
        },
        {
          term: "8 rules",
          detail:
            "A Google Ads account audit that flags what a human should look at.",
        },
      ],
    },
    builtWith: {
      heading: "Built with",
      items: [
        "Meta Marketing API",
        "TikTok Ads API",
        "Google Ads API",
        "Vercel Workflow (durable dispatcher)",
        "Supabase",
        "Claude, over the company Knowledge Base",
      ],
    },
    seoTitle: null,
    seoDescription:
      "The Cadapult: launch automation on Meta and TikTok. Tens of thousands of ads, each through a plan, human approval and a chain of gates.",
    demoContent: {
      heading: "Pull the lever",
      intro:
        "A small planned launch: one campaign, one ad set, a few toy ads. Approve it, launch it, and watch where it stops.",
      plan: {
        heading: "The plan",
        platformLabel: "Platform",
        platforms: ["Meta", "TikTok"],
        campaign: "Campaign: Spring toys",
        adset: "Ad set: Kite fans",
        budget: "Budget: under its tiered cap",
        ads: ["Paper kite", "Rubber duck", "Yo-yo", "Tin robot"],
        square: "1:1",
        tall: "9:16",
      },
      stages: [
        { name: "Plan", hint: "Opens nothing. A person approves it." },
        { name: "Gates", hint: "A chain of checks, one after another." },
        { name: "Verify", hint: "Checks every ad, makes missing sizes." },
        { name: "Open", hint: "Campaign, then ad set, under a budget cap." },
        { name: "Link", hint: "Each creative to its ad, or stop." },
      ],
      gates: {
        total: 7,
        gate: "Gate {n}",
        permission: { at: 1, name: "Permission" },
        signature: { at: 2, name: "Signature" },
        code: { at: 3, name: "One-time code" },
      },
      breaks: {
        heading: "Break it",
        expired: "The code has expired",
        missing: "An ad is missing its 9:16",
        unverified: "A creative can’t be verified",
      },
      buttons: {
        approve: "Approve plan",
        launch: "Launch",
        again: "Plan another",
      },
      code: {
        label: "One-time code",
        hint: "Bound to the person who approved, and only for a while.",
      },
      say: {
        idle: "A plan is waiting. Nothing opens until a person approves it.",
        approved:
          "Approved. The plan still opens nothing; the code says who said yes.",
        gate: "Gate {n} passed.",
        expired:
          "Gate {n}, {gate}: the code has expired. Stopped. Nothing was opened.",
        verified: "Every ad has every size it needs.",
        made: "{ad} had no {size}. Made it, carrying on.",
        opened: "Campaign opened, then the ad set, under its budget cap.",
        unverified:
          "{ad} can’t be verified. Stopped at Link: it doesn’t guess.",
        launched:
          "{n} ads are live on {platform}. For real, this takes about five minutes.",
      },
      canvasLabel:
        "A pixel catapult throws the ad tiles onto the platform’s pad once every gate has passed.",
      note: "The steps are the real process. The ads, the timing, and the number and order of the gates are not.",
    },
  },
  tr: {
    slug: "cadapult",
    name: "The C‘ad’apult",
    location: "NativeMinds. Meta ve TikTok için yayın otomasyonu",
    summary: "Önce plan, sonra yayın. Sonra reklamlar uçar.",
    headlineMetric: "On binlerce reklam yayında",
    bodyMd:
      "Reklamı üretmek işin yarısı. Birinin onu doğru hesapta, doğru bütçeyle yayına alması da gerekiyor. Cadapult bunu Meta ve TikTok'ta yapıyor (evet, cadapult: reklam fırlatıyor). Önce plan, sonra yayın: her açılış bir plan, bir insan onay kodu ve art arda dizilmiş kapılardan geçiyor; doğrulanamayan her şey duruyor.",
    facts: {
      heading: "Kayıtlarda",
      items: [
        {
          term: "On binlerce reklam",
          detail:
            "Sistemin Mayıs 2026'dan beri Meta ve TikTok'ta açtığı reklamlar; birçok reklam hesabında binlerce ad set.",
        },
        {
          term: "~5 dk",
          detail:
            "Bir kampanya, set'leri ve reklamları yaklaşık beş dakikada, insan onayıyla açılıyor.",
        },
        {
          term: "Sohbetle",
          detail:
            "Bir açılış tıklayarak değil, Claude'la konuşarak da başlayabiliyor. Aynı açılış ekrandan ya da zamanlayıcıyla da çalışıyor.",
        },
        {
          term: "Meta + TikTok",
          detail:
            "Kreatif sabitleme, kademeli bütçe tavanı, CBO ve cost-cap kampanyalar, carousel reklamlar.",
        },
        {
          term: "8 kural",
          detail:
            "Bir insanın bakması gerekenleri işaretleyen Google Ads hesap denetimi.",
        },
      ],
    },
    builtWith: {
      heading: "Kullanılanlar",
      items: [
        "Meta Marketing API",
        "TikTok Ads API",
        "Google Ads API",
        "Vercel Workflow (durable dispatcher)",
        "Supabase",
        "Şirket Knowledge Base'i üzerinden Claude",
      ],
    },
    seoTitle: null,
    seoDescription:
      "The Cadapult: Meta ve TikTok'ta yayın otomasyonu. On binlerce reklam; her biri plan, insan onayı ve art arda kapılardan geçiyor.",
    demoContent: {
      heading: "Kolu çek",
      intro:
        "Küçük, planlanmış bir açılış: bir kampanya, bir ad set, birkaç oyuncak reklam. Önce onayla, sonra yayına al; nerede durduğunu izle.",
      plan: {
        heading: "Plan",
        platformLabel: "Platform",
        platforms: ["Meta", "TikTok"],
        campaign: "Kampanya: Bahar oyuncakları",
        adset: "Ad set: Uçurtma sevenler",
        budget: "Bütçe: kademeli tavanın altında",
        ads: ["Kâğıt uçurtma", "Lastik ördek", "Yoyo", "Teneke robot"],
        square: "1:1",
        tall: "9:16",
      },
      stages: [
        { name: "Plan", hint: "Hiçbir şey açmaz. Bir insan onaylar." },
        { name: "Kapılar", hint: "Art arda dizilmiş kontroller." },
        {
          name: "Doğrula",
          hint: "Her reklamı kontrol eder, eksik boyutu üretir.",
        },
        { name: "Aç", hint: "Önce kampanya, sonra ad set; bütçe tavanıyla." },
        { name: "Bağla", hint: "Her kreatifi reklamına bağlar ya da durur." },
      ],
      gates: {
        total: 7,
        gate: "Kapı {n}",
        permission: { at: 1, name: "İzin" },
        signature: { at: 2, name: "İmza" },
        code: { at: 3, name: "Tek kullanımlık kod" },
      },
      breaks: {
        heading: "Boz bakalım",
        expired: "Kodun süresi dolmuş",
        missing: "Bir reklamın 9:16'sı eksik",
        unverified: "Bir kreatif doğrulanamıyor",
      },
      buttons: {
        approve: "Planı onayla",
        launch: "Yayına al",
        again: "Yeni plan",
      },
      code: {
        label: "Tek kullanımlık kod",
        hint: "Onaylayan kişiye bağlı ve yalnızca kısa bir süre geçerli.",
      },
      say: {
        idle: "Bir plan bekliyor. Bir insan onaylamadan hiçbir şey açılmaz.",
        approved:
          "Onaylandı. Plan hâlâ hiçbir şey açmıyor; kod, evet diyenin kim olduğunu söylüyor.",
        gate: "Kapı {n} geçildi.",
        expired:
          "Kapı {n}, {gate}: kodun süresi dolmuş. Durdu. Hiçbir şey açılmadı.",
        verified: "Her reklamın gereken bütün boyutları var.",
        made: "{ad} için {size} yoktu. Üretildi, devam.",
        opened: "Önce kampanya, sonra ad set açıldı; bütçe tavanının altında.",
        unverified:
          "{ad} doğrulanamıyor. Bağla adımında durdu: tahmin yürütmez.",
        launched:
          "{n} reklam yayında: {platform}. Gerçekte bu yaklaşık beş dakika sürüyor.",
      },
      canvasLabel:
        "Bütün kapılar geçilince piksel bir mancınık reklam karolarını platformun alanına fırlatıyor.",
      note: "Adımlar gerçek süreç. Reklamlar, süreler, kapıların sayısı ve sırası değil.",
    },
  },
  loot: [
    {
      key: "l11",
      tier: "epic",
      icon: "catapult",
      en: {
        name: "Siege Engine of Endless Volleys",
        value: "Tens of thousands of ads launched on Meta and TikTok",
      },
      tr: {
        name: "Durmayan Yaylımın Kuşatma Makinesi",
        value: "Meta ve TikTok'ta on binlerce reklam yayında",
      },
    },
  ],
};
