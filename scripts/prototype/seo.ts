/**
 * Search-snippet copy that the prototype does not have: an SEO title or
 * description where the page's own would break the limits the SEO check
 * enforces (title ≤ 60 characters with " · KazeOS", description ≤ 160).
 * Each line only shortens what the quest or post already says.
 */
import type { ContentLocale } from "@/content/common";

type Seo = { seoTitle?: string; seoDescription?: string };
export type SeoOverrides = Record<string, Partial<Record<ContentLocale, Seo>>>;

/** By quest key. */
export const QUEST_SEO: SeoOverrides = {
  forge: {
    en: {
      seoDescription:
        "A brief goes in, finished ads come out. The in-house platform I build for kitUP (37M+ users) turns a brief into video and static creative, around the clock.",
    },
    tr: {
      seoDescription:
        "İçeri bir brief girer, dışarı bitmiş reklamlar çıkar. kitUP (37 milyon+ kullanıcı) için geliştirdiğim platform günün her saati video ve statik kreatif üretir.",
    },
  },
  dna: {
    en: {
      seoDescription:
        "Creative DNA teaches a machine why an ad works: a taxonomy of 14 layers and 565 tags that Gemini applies to every creative.",
    },
    tr: {
      seoDescription:
        "Creative DNA bir makineye reklamın neden işe yaradığını öğretiyor: 14 katman ve 565 etiketlik bir taksonomi; Gemini bunu her kreatife uyguluyor.",
    },
  },
  mcp: {
    en: {
      seoDescription:
        "Five MCP servers, one conversation: designers and the UA team produce, upload, analyse and publish ads without leaving the chat.",
    },
    tr: {
      seoDescription:
        "Beş MCP server, tek sohbet: tasarımcılar ve UA ekibi sohbetten çıkmadan reklam üretiyor, yüklüyor, analiz ediyor ve yayınlıyor.",
    },
  },
  watch: {
    tr: {
      seoDescription:
        "Geceleri sayıları okuyan agent'lar: kampanya verisini okuyor, kazananları fark ediyor ve kreatif yorgunluğunu yakalıyor.",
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
    tr: {
      seoDescription:
        "Telegram'dan yönettiğin bir içerik ekibi: birkaç agent'tan oluşan bu sisteme bir iş arkadaşına yazar gibi yazıyorsun, gerisini o hallediyor.",
    },
  },
};

/** By post key. */
export const POST_SEO: SeoOverrides = {
  "hydro-lab-v2": {
    en: { seoTitle: "Hydro Lab v2.0: High-Pressure Aeroponics" },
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
