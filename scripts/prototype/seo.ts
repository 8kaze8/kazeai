/**
 * Search-snippet copy that the prototype does not have: an SEO title or
 * description where the page's own would break the limits the SEO check
 * enforces (title ≤ 60 characters with " · KazeOS", description ≤ 160) or
 * would repeat another page's. Each line only restates what the quest or
 * post already says.
 */
import type { ContentLocale } from "@/content/common";

type Seo = { seoTitle?: string; seoDescription?: string };
export type SeoOverrides = Record<string, Partial<Record<ContentLocale, Seo>>>;

/** By quest key. */
export const QUEST_SEO: SeoOverrides = {
  forge: {
    en: {
      seoDescription:
        "A brief goes in, finished ads come out. I co-lead engineering on NativeMinds’ in-house creative platform: video and static ads for 10+ apps, around the clock.",
    },
    tr: {
      seoDescription:
        "Brief girer, bitmiş reklam çıkar. NativeMinds'ın şirket içi kreatif platformunda co-lead engineer'ım: 10+ uygulamaya gece gündüz video ve statik reklam.",
    },
  },
  dna: {
    en: {
      seoDescription:
        "Creative DNA teaches a machine why an ad works: 14 layers and 565 tags, applied by Gemini every night to each creative with ad spend.",
    },
    tr: {
      seoDescription:
        "Creative DNA bir makineye reklamın neden işe yaradığını öğretiyor: 14 katman ve 565 etiket; Gemini her gece reklam harcaması olan her kreatife uyguluyor.",
    },
  },
  mcp: {
    en: {
      seoDescription:
        "Five MCP servers on Cloudflare Workers, one conversation: designers and the UA team produce, upload, analyze and publish ads without leaving the chat.",
    },
    tr: {
      seoDescription:
        "Cloudflare Workers üzerinde beş MCP server, tek sohbet: tasarımcılar ve UA ekibi sohbetten çıkmadan reklam üretiyor, yüklüyor, analiz ediyor ve yayınlıyor.",
    },
  },
  watch: {
    en: {
      seoDescription:
        "The Watchtower: agents that read campaign data at night, and the platform under them. Pipeline errors 5.7% → 1.8%, dashboard 9 s → 0.7 s.",
    },
    tr: {
      seoDescription:
        "The Watchtower: geceleri kampanya verisini okuyan agent'lar ve altlarındaki platform. Pipeline hataları %5,7 → %1,8, dashboard 9 sn → 0,7 sn.",
    },
  },
  leanbot: {
    en: {
      seoDescription:
        "LeanBot: a multi-agent e-commerce support system I built as AI Product Manager at OBK Automation, one of 11 AI automation projects there.",
    },
    tr: {
      seoDescription:
        "LeanBot: OBK Automation'da AI Product Manager'ken geliştirdiğim, e-ticaret için çoklu agent'lı destek sistemi; oradaki 11 AI otomasyon projesinden biri.",
    },
  },
  mimario: {
    en: {
      seoDescription:
        "Mimario is a RAG assistant for building regulations: ask in plain language, get the part of the code that applies.",
    },
    tr: {
      seoDescription:
        "Mimario, yapı yönetmelikleri için bir RAG asistanı: sade bir dille sor, yönetmeliğin geçerli kısmını al.",
    },
  },
  social: {
    en: {
      seoDescription:
        "Social Media Agent: a content team of several agents, run from Telegram. You text it like a colleague, approve its drafts, and it posts.",
    },
    tr: {
      seoDescription:
        "Social Media Agent: Telegram'dan yönetilen, birkaç agent'lı bir içerik ekibi. İş arkadaşına yazar gibi yazıyor, taslakları onaylıyorsun; o paylaşıyor.",
    },
  },
  medi: {
    en: {
      seoDescription:
        "Medi AI: a Gemini and LangChain health assistant, built in a 48-hour Google ideathon.",
    },
    tr: {
      seoDescription:
        "Medi AI: 48 saatlik bir Google ideathon'unda Gemini ve LangChain ile yapılmış bir sağlık asistanı.",
    },
  },
};

/** By post key. */
export const POST_SEO: SeoOverrides = {
  "talking-to-basil": {
    en: {
      seoDescription:
        "Coming soon: Talking to Basil, a customized GPT agent. Still tied up with string, and the pages are blank.",
    },
    tr: {
      seoDescription:
        "Yakında: Basil ile konuşmak, özelleştirilmiş bir GPT agent'ı. Hâlâ iple bağlı, sayfaları boş.",
    },
  },
  "hydro-lab-v2": {
    en: {
      seoTitle: "Hydro Lab v2.0: High-Pressure Aeroponics",
      seoDescription:
        "Coming soon: Hydro Lab v2.0 and the switch to high-pressure aeroponics. Still tied up with string, and the pages are blank.",
    },
    tr: {
      seoDescription:
        "Yakında: Hydro Lab v2.0 ve yüksek basınçlı aeroponiğe geçiş. Hâlâ iple bağlı, sayfaları boş.",
    },
  },
  "desktop-environment-in-html": {
    en: {
      seoDescription:
        "Coming soon: creating a ‘desktop environment’ in HTML/Tailwind. Still tied up with string, and the pages are blank.",
    },
    tr: {
      seoDescription:
        "Yakında: HTML/Tailwind ile bir ‘masaüstü ortamı’ yapmak. Hâlâ iple bağlı, sayfaları boş.",
    },
  },
};

type Row = { key: string; translations: Record<string, unknown> };

/** Applies the overrides to merged seed rows (unknown keys throw). */
export function withSeo<T extends Row>(
  entity: string,
  rows: T[],
  overrides: SeoOverrides,
): T[] {
  const known = new Set(rows.map((r) => r.key));
  for (const k of Object.keys(overrides)) {
    if (!known.has(k)) throw new Error(`seo.${entity}.${k}: unknown key`);
  }
  return rows.map((r) => {
    const byLocale = overrides[r.key];
    if (!byLocale) return r;
    const translations = { ...r.translations };
    for (const [locale, seo] of Object.entries(byLocale)) {
      const t = translations[locale];
      if (typeof t !== "object" || t === null) {
        throw new Error(`seo.${entity}.${r.key}.${locale}: no translation`);
      }
      translations[locale] = { ...t, ...seo };
    }
    return { ...r, translations };
  });
}
