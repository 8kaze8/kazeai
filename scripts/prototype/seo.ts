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
        "A brief goes in, finished ads come out. I co-lead engineering on NativeMinds’ Marketing OS: 15K+ AI creatives, a static ad in about six minutes.",
    },
    tr: {
      seoDescription:
        "Brief girer, bitmiş reklam çıkar. NativeMinds'ın Marketing OS'inde co-lead engineer'ım: 15 bin+ AI kreatif, statik reklam yaklaşık altı dakikada.",
    },
  },
  dna: {
    en: {
      seoDescription:
        "Creative DNA tags every ad on 14 layers (~74K creatives) to find what wins. The best combinations return ~1.6–1.9× the average LTV4 ROAS.",
    },
    tr: {
      seoDescription:
        "Creative DNA neyin kazandığını bulmak için her reklamı 14 katmanda etiketliyor (~74 bin kreatif). En iyi kombinasyonlar ortalamanın ~1,6–1,9 katı LTV4 ROAS.",
    },
  },
  mcp: {
    en: {
      seoDescription:
        "The Summoning Circle: the company Knowledge Base over MCP. ~115 tools let every employee’s Claude launch ads, change rules and scan rivals.",
    },
    tr: {
      seoDescription:
        "The Summoning Circle: MCP üzerinden şirket Knowledge Base'i. ~115 araçla her çalışanın Claude'u reklam açıyor, kural değiştiriyor, rakip tarıyor.",
    },
  },
  watch: {
    en: {
      seoDescription:
        "The Watchtower: a rule engine that reads ad metrics every 15 minutes across 22 ad accounts and pauses or scales by rule, with a human on budget.",
    },
    tr: {
      seoDescription:
        "The Watchtower: 22 reklam hesabında metrikleri 15 dakikada bir okuyup kurala göre durduran ya da ölçekleyen kural motoru; bütçe kararı insanda.",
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
