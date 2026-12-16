import type { AddedQuest } from "./types";

export const treasury: AddedQuest<"treasury"> = {
  base: {
    key: "treasury",
    icon: "treasury",
    accent: "amber",
    demoKey: "treasury",
  },
  en: {
    slug: "treasury",
    name: "The Treasury",
    location: "NativeMinds. AI cost tracking (FinOps)",
    summary: "Every generated frame has a price. Somebody counts.",
    headlineMetric: "~6% of the manual cost",
    bodyMd:
      "Generative AI is billed by the call, and the calls add up fast. Here every call carries its own cost, the ledger is checked against the vendors’ invoices, and spending has caps per person, per key and per account. I own FinOps for a six-figure annual generative-AI budget.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "~6%",
          detail:
            "Monthly production spend, against doing the same work by hand. An estimate, at an assumed hourly rate.",
        },
        {
          term: "55%",
          detail:
            "Of one video model’s cost records were phantom. Found and fixed.",
        },
        {
          term: "12%",
          detail:
            "The gap between our ledger and the invoice. Found and closed: $0 unexplained.",
        },
        {
          term: "Estimate first",
          detail: "A tool that prices a generation before it runs.",
        },
        {
          term: "Caps",
          detail:
            "Spend caps per person, key and account, with spike alarms and a kill-switch.",
        },
      ],
    },
    builtWith: null,
    seoTitle: null,
    seoDescription:
      "The Treasury: FinOps for a six-figure generative-AI budget. Per-call costs, a ledger checked against invoices, phantom costs found and fixed.",
    demoContent: {
      money: "${n}",
      ledger: {
        heading: "Reconcile the ledger",
        intro:
          "Our ledger says we spent more than the vendor billed. Some lines are phantoms: the same job, counted twice. Tap them out until nothing is unexplained.",
        ledgerTitle: "Our ledger (toy $)",
        invoiceTitle: "Vendor invoice",
        billed: "Billed",
        ledgerTotal: "Our ledger",
        unexplained: "Unexplained",
        found: "Phantoms found: {n} of {total}",
        struck: "struck out as a phantom",
        stamp: "Reconciled",
        reset: "Reset the ledger",
        lines: [
          { job: "#01", kind: "image", model: "model A", cents: 260 },
          { job: "#02", kind: "video", model: "model V", cents: 200 },
          { job: "#03", kind: "image", model: "model A", cents: 340 },
          { job: "#02", kind: "video", model: "model V", cents: 200 },
          { job: "#04", kind: "video", model: "model W", cents: 2600 },
          { job: "#05", kind: "video", model: "model V", cents: 200 },
          { job: "#06", kind: "image", model: "model B", cents: 1200 },
          { job: "#05", kind: "video", model: "model V", cents: 200 },
          { job: "#07", kind: "video", model: "model V", cents: 200 },
          { job: "#07", kind: "video", model: "model V", cents: 200 },
        ],
        status: {
          idle: "Ledger and invoice disagree. Find the phantom lines.",
          hit: "Job {job} was counted twice. Phantom struck out.",
          original:
            "This {job} is the real one. Its twin further down is the phantom.",
          real: "Job {job} is on the invoice. It stays.",
          hint: "Hint: look for a job number that shows up twice.",
          done: "$0 unexplained. The ledger matches the invoice.",
        },
      },
      cap: {
        heading: "Spend cap",
        intro:
          "Every key has a cap. Start a runaway loop and watch what happens at the line.",
        keyName: "Key: demo-render",
        capLabel: "Cap {amount}",
        spent: "Spent {amount}",
        blocked: "Refused calls: {n}",
        meterLabel: "Spend on this key against its cap",
        alarm: "Spike alarm",
        kill: "Kill-switch",
        on: "on",
        off: "off",
        spike: "Start a spike",
        reset: "Reset the key",
        baseCents: 500,
        capCents: 2000,
        callCents: 150,
        alarmCents: 1500,
        status: {
          idle: "A normal day. Spend is well under the cap.",
          spiking: "A loop is firing calls, fast.",
          alarm: "Spike alarm: spend is climbing fast. Someone gets pinged.",
          killed:
            "Kill-switch: the key stops at the cap. Every call after that is refused.",
        },
      },
      note: "Amounts, jobs and models are toys. Real: a 12% ledger-vs-invoice gap closed to $0 unexplained, and 55% of one video model’s cost records found phantom.",
    },
  },
  tr: {
    slug: "treasury",
    name: "The Treasury",
    location: "NativeMinds. AI maliyet takibi (FinOps)",
    summary: "Üretilen her karenin bir bedeli var. Biri sayıyor.",
    headlineMetric: "Elle yapmanın ~%6'sı",
    bodyMd:
      "Üretken AI çağrı başına faturalanıyor ve çağrılar hızla birikiyor. Burada her çağrı kendi maliyetini taşıyor, defter sağlayıcıların faturalarıyla karşılaştırılıyor ve harcamanın kişi, anahtar ve hesap bazında tavanı var. Yıllık altı haneli bir üretken AI bütçesinin FinOps'u bende.",
    facts: {
      heading: "Kayıtlarda",
      items: [
        {
          term: "~%6",
          detail:
            "Aylık üretim harcamasının, aynı işi elle yapmanın maliyetine oranı. Tahmini, varsayılan bir saat ücretiyle.",
        },
        {
          term: "%55",
          detail:
            "Bir video modelinin maliyet kayıtlarının hayali olan kısmı. Bulundu, düzeltildi.",
        },
        {
          term: "%12",
          detail:
            "Defterimizle fatura arasındaki fark. Bulundu, kapatıldı: açıklanamayan $0.",
        },
        {
          term: "Önce tahmin",
          detail: "Bir üretimin maliyetini daha çalışmadan hesaplayan araç.",
        },
        {
          term: "Tavanlar",
          detail:
            "Kişi, anahtar ve hesap bazında harcama tavanları; sıçrama alarmları ve kill-switch.",
        },
      ],
    },
    builtWith: null,
    seoTitle: null,
    seoDescription:
      "The Treasury: altı haneli bir üretken AI bütçesinin FinOps'u. Çağrı başına maliyet, faturayla karşılaştırılan defter, bulunan hayali maliyetler.",
    demoContent: {
      money: "${n}",
      ledger: {
        heading: "Defteri denkleştir",
        intro:
          "Defterimize göre sağlayıcının faturaladığından fazla harcamışız. Bazı satırlar hayali: aynı iş, iki kez yazılmış. Açıklanamayan bir şey kalmayana kadar onları ayıkla.",
        ledgerTitle: "Defterimiz (oyuncak $)",
        invoiceTitle: "Sağlayıcı faturası",
        billed: "Faturalanan",
        ledgerTotal: "Defterimiz",
        unexplained: "Açıklanamayan",
        found: "Bulunan hayali kayıt: {n}/{total}",
        struck: "hayali kayıt olarak silindi",
        stamp: "Denk",
        reset: "Defteri sıfırla",
        lines: [
          { job: "#01", kind: "görsel", model: "model A", cents: 260 },
          { job: "#02", kind: "video", model: "model V", cents: 200 },
          { job: "#03", kind: "görsel", model: "model A", cents: 340 },
          { job: "#02", kind: "video", model: "model V", cents: 200 },
          { job: "#04", kind: "video", model: "model W", cents: 2600 },
          { job: "#05", kind: "video", model: "model V", cents: 200 },
          { job: "#06", kind: "görsel", model: "model B", cents: 1200 },
          { job: "#05", kind: "video", model: "model V", cents: 200 },
          { job: "#07", kind: "video", model: "model V", cents: 200 },
          { job: "#07", kind: "video", model: "model V", cents: 200 },
        ],
        status: {
          idle: "Defterle fatura tutmuyor. Hayali satırları bul.",
          hit: "{job} numaralı iş iki kez yazılmış. Hayali kayıt silindi.",
          original: "Bu {job} gerçek olan. Aşağıdaki ikizi hayali.",
          real: "{job} numaralı iş faturada var. Kalıyor.",
          hint: "İpucu: iki kez geçen bir iş numarası ara.",
          done: "Açıklanamayan $0. Defter faturayla birebir tutuyor.",
        },
      },
      cap: {
        heading: "Harcama tavanı",
        intro:
          "Her anahtarın bir tavanı var. Kontrolden çıkmış bir döngü başlat, çizgiye gelince ne olduğunu izle.",
        keyName: "Anahtar: demo-render",
        capLabel: "Tavan {amount}",
        spent: "Harcanan {amount}",
        blocked: "Reddedilen çağrı: {n}",
        meterLabel: "Bu anahtarın harcaması ve tavanı",
        alarm: "Sıçrama alarmı",
        kill: "Kill-switch",
        on: "açık",
        off: "kapalı",
        spike: "Sıçrama başlat",
        reset: "Anahtarı sıfırla",
        baseCents: 500,
        capCents: 2000,
        callCents: 150,
        alarmCents: 1500,
        status: {
          idle: "Sıradan bir gün. Harcama tavanın epey altında.",
          spiking: "Bir döngü art arda çağrı atıyor.",
          alarm:
            "Sıçrama alarmı: harcama hızla tırmanıyor. Birine haber gidiyor.",
          killed:
            "Kill-switch: anahtar tavanda duruyor. Ondan sonraki her çağrı reddediliyor.",
        },
      },
      note: "Tutarlar, işler ve modeller oyuncak. Gerçek olanlar: defterle fatura arasındaki %12'lik fark kapatıldı, açıklanamayan $0 kaldı; bir video modelinin maliyet kayıtlarının %55'i hayali çıktı.",
    },
  },
  loot: [
    {
      key: "l15",
      tier: "epic",
      icon: "treasury",
      en: {
        name: "Ledger of the Phantom Coin",
        value: "55% phantom costs found in one model’s records",
      },
      tr: {
        name: "Hayalet Sikkenin Defteri",
        value: "Bir modelin kayıtlarında %55 hayali maliyet bulundu",
      },
    },
  ],
};
