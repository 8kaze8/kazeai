import type { AddedQuest } from "./types";

export const scrying: AddedQuest<"scrying"> = {
  base: {
    key: "scrying",
    icon: "scrying",
    accent: "sky",
    demoKey: "scrying",
  },
  en: {
    slug: "scrying-pool",
    name: "The Scrying Pool",
    location: "NativeMinds. Competitor intelligence",
    summary: "Look into the water. See what everyone else is running.",
    headlineMetric: "325 rivals watched",
    bodyMd:
      "Knowing your own ads is not enough. You also want to know what everyone else is testing this week. The Scrying Pool scans competitors’ ads on Meta, Google and TikTok every week, and a Gemini orchestrator takes each one apart to see why it might work.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "325 rivals",
          detail:
            "Active competitors watched, with 108,838 of their ads collected.",
        },
        {
          term: "172 scans",
          detail: "Automatic weekly scans across Meta, Google and TikTok.",
        },
        {
          term: "3 strategies",
          detail:
            "Per competitor ad: Gemini reads its visual DNA and its copy, fal.ai drafts three variation strategies and outpaints the image from 4:5 to 9:16.",
        },
        {
          term: "Manifest V3",
          detail:
            "A Chrome extension that captures Facebook Ad Library data from its GraphQL traffic.",
        },
      ],
    },
    builtWith: {
      heading: "Built with",
      items: [
        "Facebook Ad Library",
        "Google Ads Transparency Center",
        "Chrome extension (Manifest V3)",
        "n8n + LangChain",
        "Gemini",
        "fal.ai",
      ],
    },
    seoTitle: null,
    seoDescription:
      "The Scrying Pool: competitor intelligence that scans 325 rivals’ ads on Meta, Google and TikTok every week. 108K+ ads collected so far.",
    demoContent: {
      heading: "Look into the pool",
      text: "Touch the water. A rival’s ad comes up, Gemini reads what it is made of, and fal.ai drafts three ways to answer it, then stretches the picture from feed to story.",
      poolLabel:
        "A dark pool of pixel water. Touch it, or press Scry, to bring up a rival’s ad.",
      adLabel:
        "A {platform} ad from {brand}: “{headline}”, with a {cta} button.",
      scry: "Scry",
      again: "Scry again",
      status: {
        idle: "The water is still. Touch it, or press Scry.",
        rising: "Something rises: a {platform} ad from {brand}.",
        reading: "Gemini reads its visual DNA and its copy.",
        drafting: "fal.ai drafts three variation strategies.",
        outpainting: "Outpainting the picture from 4:5 to 9:16.",
        done: "{brand} is read. Touch the water for another rival.",
      },
      platforms: ["Meta", "Google", "TikTok"],
      dna: {
        heading: "Visual DNA",
        layers: ["Hook", "Format", "Talent", "Text"],
      },
      strategiesHeading: "Three ways to answer",
      outpaint: {
        heading: "Feed to story",
        ratio: "4:5 → 9:16",
        label: "The {brand} ad, outpainted from 4:5 to 9:16.",
      },
      ads: [
        {
          brand: "Brand A",
          headline: "Still drinking cold coffee?",
          cta: "Shop now",
          platform: 0,
          dna: [
            "A question",
            "UGC selfie video",
            "Face in the first 2 s",
            "Burned-in captions",
          ],
          strategies: [
            {
              name: "Same hook, new face",
              line: "Keep the question, cast a different creator.",
            },
            {
              name: "Answer the question",
              line: "Open on the product solving it, no talking head.",
            },
            {
              name: "Flip the format",
              line: "Turn the selfie video into a three-card carousel.",
            },
          ],
        },
        {
          brand: "Brand B",
          headline: "3 things I wish I knew",
          cta: "Learn more",
          platform: 2,
          dna: [
            "A list",
            "Talking head",
            "Creator, logo at the end",
            "The list on screen",
          ],
          strategies: [
            {
              name: "Shorter list",
              line: "Cut it to one thing and land it in 5 s.",
            },
            {
              name: "Product as number three",
              line: "Make the last item the product itself.",
            },
            {
              name: "Static version",
              line: "One card per item, for the feed.",
            },
          ],
        },
        {
          brand: "Brand C",
          headline: "Half price, this week only",
          cta: "Get offer",
          platform: 1,
          dna: ["An offer", "Static image", "No people", "Big price text"],
          strategies: [
            {
              name: "Add a face",
              line: "Same offer, held up by a person.",
            },
            {
              name: "Lead with the pain",
              line: "Problem first, price second.",
            },
            {
              name: "Countdown",
              line: "Turn the deadline into a ticking clock.",
            },
          ],
        },
      ],
      counter:
        "{rivals} rivals watched · {ads} of their ads collected · {scans} automatic scans",
      seen: "Scried here: {n}",
      note: "The brands, ads and tags are made up. The totals are real.",
      rivals: 325,
      adsCollected: 108838,
      scans: 172,
    },
  },
  tr: {
    slug: "scrying-pool",
    name: "The Scrying Pool",
    location: "NativeMinds. Rakip istihbaratı",
    summary: "Suya bak. Herkesin ne yayınladığını gör.",
    headlineMetric: "325 rakip izleniyor",
    bodyMd:
      "Kendi reklamlarını bilmek yetmez. Bu hafta herkesin neyi test ettiğini de bilmek istersin. The Scrying Pool rakiplerin Meta, Google ve TikTok'taki reklamlarını her hafta tarıyor; bir Gemini orkestratörü de her reklamı parçalarına ayırıp neden işleyebileceğine bakıyor.",
    facts: {
      heading: "Kayıtlarda",
      items: [
        {
          term: "325 rakip",
          detail: "İzlenen aktif rakip; 108.838 reklamları toplandı.",
        },
        {
          term: "172 tarama",
          detail: "Meta, Google ve TikTok'ta haftalık otomatik taramalar.",
        },
        {
          term: "3 strateji",
          detail:
            "Her rakip reklamı için: Gemini görsel DNA'sını ve metnini okuyor, fal.ai üç varyasyon stratejisi çiziyor ve görseli 4:5'ten 9:16'ya genişletiyor.",
        },
        {
          term: "Manifest V3",
          detail:
            "Facebook Ad Library verisini GraphQL trafiğinden yakalayan bir Chrome eklentisi.",
        },
      ],
    },
    builtWith: {
      heading: "Kullanılanlar",
      items: [
        "Facebook Ad Library",
        "Google Ads Transparency Center",
        "Chrome eklentisi (Manifest V3)",
        "n8n + LangChain",
        "Gemini",
        "fal.ai",
      ],
    },
    seoTitle: null,
    seoDescription:
      "The Scrying Pool: 325 rakibin Meta, Google ve TikTok reklamlarını her hafta tarayan rakip istihbaratı. Şimdiye kadar 108 bin+ reklam.",
    demoContent: {
      heading: "Havuza bak",
      text: "Suya dokun. Bir rakibin reklamı yüzeye çıkıyor; Gemini neyden yapıldığını okuyor, fal.ai ona cevap vermenin üç yolunu çiziyor ve görseli feed'den story'ye uzatıyor.",
      poolLabel:
        "Karanlık, pikselli bir su. Bir rakibin reklamını çıkarmak için dokun ya da Suya bak'a bas.",
      adLabel:
        "{brand} imzalı bir {platform} reklamı: “{headline}”, {cta} butonuyla.",
      scry: "Suya bak",
      again: "Bir daha bak",
      status: {
        idle: "Su durgun. Ona dokun ya da Suya bak'a bas.",
        rising: "{brand} imzalı bir {platform} reklamı yüzeye çıkıyor.",
        reading: "Gemini görsel DNA'sını ve metnini okuyor.",
        drafting: "fal.ai üç varyasyon stratejisi çiziyor.",
        outpainting: "Görsel 4:5'ten 9:16'ya genişletiliyor.",
        done: "{brand} okundu. Başka bir rakip için suya yine dokun.",
      },
      platforms: ["Meta", "Google", "TikTok"],
      dna: {
        heading: "Görsel DNA",
        layers: ["Hook", "Format", "Oyuncu", "Metin"],
      },
      strategiesHeading: "Cevap vermenin üç yolu",
      outpaint: {
        heading: "Feed'den story'ye",
        ratio: "4:5 → 9:16",
        label: "{brand} reklamı, 4:5'ten 9:16'ya genişletilmiş.",
      },
      ads: [
        {
          brand: "Marka A",
          headline: "Hâlâ soğuk kahve mi?",
          cta: "Satın al",
          platform: 0,
          dna: [
            "Bir soru",
            "UGC selfie video",
            "İlk 2 sn'de yüz",
            "Gömülü altyazı",
          ],
          strategies: [
            {
              name: "Aynı hook, yeni yüz",
              line: "Soruyu koru, başka bir creator'la çek.",
            },
            {
              name: "Soruyu cevapla",
              line: "Konuşan kafa yok; ürünün sorunu çözdüğü anla aç.",
            },
            {
              name: "Formatı çevir",
              line: "Selfie videoyu üç kartlık bir carousel'e çevir.",
            },
          ],
        },
        {
          brand: "Marka B",
          headline: "Keşke önceden bilseydim: 3 şey",
          cta: "Daha fazla",
          platform: 2,
          dna: [
            "Bir liste",
            "Konuşan kafa",
            "Creator, logo en sonda",
            "Ekranda liste",
          ],
          strategies: [
            {
              name: "Kısa liste",
              line: "Tek maddeye indir, 5 saniyede bitir.",
            },
            {
              name: "Üçüncü madde ürün",
              line: "Listenin son maddesi ürünün kendisi olsun.",
            },
            {
              name: "Statik versiyon",
              line: "Feed için her maddeye bir kart.",
            },
          ],
        },
        {
          brand: "Marka C",
          headline: "Bu hafta yarı fiyatına",
          cta: "Fırsatı al",
          platform: 1,
          dna: ["Bir teklif", "Statik görsel", "İnsan yok", "Kocaman fiyat"],
          strategies: [
            {
              name: "Yüz ekle",
              line: "Aynı teklif, bir insanın elinde.",
            },
            {
              name: "Dertle aç",
              line: "Önce sorun, fiyat sonra.",
            },
            {
              name: "Geri sayım",
              line: "Son tarihi işleyen bir saate çevir.",
            },
          ],
        },
      ],
      counter:
        "{rivals} rakip izleniyor · {ads} reklamları toplandı · {scans} otomatik tarama",
      seen: "Burada bakılan: {n}",
      note: "Markalar, reklamlar ve etiketler uydurma. Toplamlar gerçek.",
      rivals: 325,
      adsCollected: 108838,
      scans: 172,
    },
  },
  loot: [
    {
      key: "l12",
      tier: "rare",
      icon: "scrying",
      en: { name: "Seeing Stone", value: "325 rivals, 108K+ of their ads" },
      tr: { name: "Gören Taş", value: "325 rakip, 108 bin+ reklamları" },
    },
  ],
};
