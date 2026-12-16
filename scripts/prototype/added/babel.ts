import type { AddedQuest } from "./types";

export const babel: AddedQuest<"babel"> = {
  base: {
    key: "babel",
    icon: "babel",
    accent: "mint",
    demoKey: "babel",
  },
  en: {
    slug: "babel-gate",
    name: "The Babel Gate",
    location: "NativeMinds. Localization",
    summary: "One ad goes in. It comes out speaking twenty languages.",
    headlineMetric: "20+ languages",
    bodyMd:
      "An ad that works in English might work in Portuguese too, if somebody remakes it properly. The Babel Gate does the remaking, images and video, for 20+ languages, and a human approves every version before it goes anywhere.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "16,792",
          detail:
            "Language versions made from 5,421 creatives. Some went out in 12 languages.",
        },
        {
          term: "~2 min / ~49 min",
          detail:
            "Median time to localize an image / a video, approval included.",
        },
        {
          term: "20+",
          detail:
            "Languages we advertise in. Counting market variants, such as Brazilian Portuguese, the codes come to about 25.",
        },
        {
          term: "~21%",
          detail:
            "More super-winner creatives after the localization line opened. One before/after reading (August 2026), not a controlled test.",
        },
      ],
    },
    builtWith: null,
    seoTitle: null,
    seoDescription:
      "The Babel Gate: ad localization in 20+ languages. 5,421 creatives became 16,792 language versions; an image takes about two minutes.",
    demoContent: {
      heading: "Send an ad through the gate",
      intro:
        "Pick the languages. The gate remakes the ad in each one, and nothing ships until a human approves it. Here, that human is you.",
      pickLabel: "Languages",
      sourceTag: "source",
      adLabel: "Toy ad: a cat reading a book",
      gateLabel: "The Babel Gate",
      send: "Open the gate ({n})",
      approve: "Approve",
      approved: "Approved",
      approveLabel: "Approve the {lang} version",
      status: {
        idle: "One ad, waiting at the gate.",
        running: "Remaking the ad in {n} languages…",
        review: "{a} of {n} versions approved. The rest are waiting for you.",
        done: "All {n} versions approved. Now they can ship.",
      },
      languages: [
        {
          code: "en",
          name: "English",
          headline: "Read a book in 15 minutes",
          cta: "Try it free",
          rtl: false,
        },
        {
          code: "tr",
          name: "Turkish",
          headline: "15 dakikada bir kitap oku",
          cta: "Ücretsiz dene",
          rtl: false,
        },
        {
          code: "de",
          name: "German",
          headline: "Lies ein Buch in 15 Minuten",
          cta: "Kostenlos testen",
          rtl: false,
        },
        {
          code: "fr",
          name: "French",
          headline: "Lisez un livre en 15 minutes",
          cta: "Essai gratuit",
          rtl: false,
        },
        {
          code: "es",
          name: "Spanish",
          headline: "Lee un libro en 15 minutos",
          cta: "Pruébalo gratis",
          rtl: false,
        },
        {
          code: "pt-BR",
          name: "Portuguese (Brazil)",
          headline: "Leia um livro em 15 minutos",
          cta: "Experimente grátis",
          rtl: false,
        },
        {
          code: "it",
          name: "Italian",
          headline: "Leggi un libro in 15 minuti",
          cta: "Provalo gratis",
          rtl: false,
        },
        {
          code: "ja",
          name: "Japanese",
          headline: "15分で本を1冊読もう",
          cta: "無料で試す",
          rtl: false,
        },
        {
          code: "ko",
          name: "Korean",
          headline: "15분 만에 책 한 권 읽기",
          cta: "무료 체험하기",
          rtl: false,
        },
        {
          code: "id",
          name: "Indonesian",
          headline: "Baca satu buku dalam 15 menit",
          cta: "Coba gratis",
          rtl: false,
        },
        {
          code: "pl",
          name: "Polish",
          headline: "Przeczytaj książkę w 15 minut",
          cta: "Wypróbuj za darmo",
          rtl: false,
        },
        {
          code: "ar",
          name: "Arabic",
          headline: "اقرأ كتابًا في 15 دقيقة",
          cta: "جرّبه مجانًا",
          rtl: true,
        },
      ],
      timing: {
        heading: "Median time per version, approval included",
        image: "Image",
        video: "Video",
        imageMinutes: 2,
        videoMinutes: 49,
        value: "~{m} min",
        secondsPerMinute: 0.1,
        scale: "Scaled: one minute here takes {s} s.",
        run: "Run the clock",
      },
      note: "The ad is a toy, and the gate here is instant. The language counts and the median times are real.",
    },
  },
  tr: {
    slug: "babel-gate",
    name: "The Babel Gate",
    location: "NativeMinds. Lokalizasyon",
    summary: "İçeri bir reklam girer. Yirmi dil konuşarak çıkar.",
    headlineMetric: "20+ dil",
    bodyMd:
      "İngilizcede işleyen bir reklam Portekizcede de işleyebilir; biri onu düzgünce yeniden yaparsa. The Babel Gate bu işi görsel ve video için 20'den fazla dilde yapıyor; her versiyonu, bir yere gitmeden önce bir insan onaylıyor.",
    facts: {
      heading: "Kayıtlarda",
      items: [
        {
          term: "16.792",
          detail:
            "5.421 kreatiften üretilen dil versiyonu. Bazıları 12 dilde yayına çıktı.",
        },
        {
          term: "~2 dk / ~49 dk",
          detail:
            "Bir görselin / bir videonun lokalizasyonu, medyan süre, onay dahil.",
        },
        {
          term: "20+",
          detail:
            "Reklam verdiğimiz dil. Brezilya Portekizcesi gibi pazar varyantları da sayılınca dil kodu 25'e yaklaşıyor.",
        },
        {
          term: "~%21",
          detail:
            "Lokalizasyon hattı açıldıktan sonra süper kazanan kreatif sayısındaki artış. Tek bir önce/sonra gözlemi (Ağustos 2026), kontrollü deney değil.",
        },
      ],
    },
    builtWith: null,
    seoTitle: null,
    seoDescription:
      "The Babel Gate: 20+ dilde reklam lokalizasyonu. 5.421 kreatif 16.792 dil versiyonuna dönüştü; bir görsel yaklaşık iki dakikada hazır.",
    demoContent: {
      heading: "Reklamı kapıdan geçir",
      intro:
        "Dilleri seç. Kapı reklamı her birinde yeniden yapar; bir insan onaylamadan hiçbiri yayına çıkmaz. Burada o insan sensin.",
      pickLabel: "Diller",
      sourceTag: "kaynak",
      adLabel: "Oyuncak reklam: kitap okuyan bir kedi",
      gateLabel: "The Babel Gate",
      send: "Kapıyı aç ({n})",
      approve: "Onayla",
      approved: "Onaylandı",
      approveLabel: "{lang} versiyonunu onayla",
      status: {
        idle: "Kapıda bekleyen tek bir reklam.",
        running: "Reklam {n} dilde yeniden yapılıyor…",
        review: "{n} versiyonun {a} tanesi onaylandı. Kalanlar seni bekliyor.",
        done: "{n} versiyonun hepsi onaylandı. Artık yayına çıkabilirler.",
      },
      languages: [
        {
          code: "en",
          name: "İngilizce",
          headline: "Read a book in 15 minutes",
          cta: "Try it free",
          rtl: false,
        },
        {
          code: "tr",
          name: "Türkçe",
          headline: "15 dakikada bir kitap oku",
          cta: "Ücretsiz dene",
          rtl: false,
        },
        {
          code: "de",
          name: "Almanca",
          headline: "Lies ein Buch in 15 Minuten",
          cta: "Kostenlos testen",
          rtl: false,
        },
        {
          code: "fr",
          name: "Fransızca",
          headline: "Lisez un livre en 15 minutes",
          cta: "Essai gratuit",
          rtl: false,
        },
        {
          code: "es",
          name: "İspanyolca",
          headline: "Lee un libro en 15 minutos",
          cta: "Pruébalo gratis",
          rtl: false,
        },
        {
          code: "pt-BR",
          name: "Portekizce (Brezilya)",
          headline: "Leia um livro em 15 minutos",
          cta: "Experimente grátis",
          rtl: false,
        },
        {
          code: "it",
          name: "İtalyanca",
          headline: "Leggi un libro in 15 minuti",
          cta: "Provalo gratis",
          rtl: false,
        },
        {
          code: "ja",
          name: "Japonca",
          headline: "15分で本を1冊読もう",
          cta: "無料で試す",
          rtl: false,
        },
        {
          code: "ko",
          name: "Korece",
          headline: "15분 만에 책 한 권 읽기",
          cta: "무료 체험하기",
          rtl: false,
        },
        {
          code: "id",
          name: "Endonezce",
          headline: "Baca satu buku dalam 15 menit",
          cta: "Coba gratis",
          rtl: false,
        },
        {
          code: "pl",
          name: "Lehçe",
          headline: "Przeczytaj książkę w 15 minut",
          cta: "Wypróbuj za darmo",
          rtl: false,
        },
        {
          code: "ar",
          name: "Arapça",
          headline: "اقرأ كتابًا في 15 دقيقة",
          cta: "جرّبه مجانًا",
          rtl: true,
        },
      ],
      timing: {
        heading: "Versiyon başına medyan süre, onay dahil",
        image: "Görsel",
        video: "Video",
        imageMinutes: 2,
        videoMinutes: 49,
        value: "~{m} dk",
        secondsPerMinute: 0.1,
        scale: "Ölçekli: buradaki bir dakika {s} sn sürüyor.",
        run: "Saati başlat",
      },
      note: "Reklam bir oyuncak, buradaki kapı da anında çalışıyor. Dil sayıları ve medyan süreler gerçek.",
    },
  },
  loot: [
    {
      key: "l13",
      tier: "rare",
      icon: "babel",
      en: {
        name: "Tongue of Many Lands",
        value: "5,421 creatives, 16,792 language versions",
      },
      tr: {
        name: "Çok Diyarın Dili",
        value: "5.421 kreatif, 16.792 dil versiyonu",
      },
    },
  ],
};
