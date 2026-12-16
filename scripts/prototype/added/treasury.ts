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
    headlineMetric: "Every call carries its cost",
    bodyMd:
      "Generative AI is billed by the call, and the calls add up fast. Here every call carries its own cost, the ledger is checked against the vendors’ invoices, and spending has caps per person, per key and per account. I own FinOps for the studio’s generative-AI spend.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "Per call",
          detail:
            "Every generation is written to the ledger with its own cost, model and owner.",
        },
        {
          term: "Phantom costs",
          detail:
            "One video model was recording costs that were never billed. Found and fixed.",
        },
        {
          term: "Reconciled",
          detail:
            "The ledger is checked against the vendors’ invoices until every line is explained.",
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
      "The Treasury: FinOps for generative-AI spend. Per-call costs, a ledger reconciled against invoices, spend caps, phantom costs found and fixed.",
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
          { job: "#04", kind: "video", model: "model W", cents: 3600 },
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
          done: "Nothing unexplained. The ledger matches the invoice.",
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
      note: "Amounts, jobs, models and the size of the gap are toys. Real: the ledger is reconciled against the invoices, and one model’s phantom costs were found and fixed.",
    },
  },
  tr: {
    slug: "treasury",
    name: "The Treasury",
    location: "NativeMinds. AI maliyet takibi (FinOps)",
    summary: "Üretilen her karenin bir bedeli var. Biri sayıyor.",
    headlineMetric: "Her çağrı kendi maliyetini taşır",
    bodyMd:
      "Üretken AI çağrı başına faturalanıyor ve çağrılar hızla birikiyor. Burada her çağrı kendi maliyetini taşıyor, defter sağlayıcıların faturalarıyla karşılaştırılıyor ve harcamanın kişi, anahtar ve hesap bazında tavanı var. Stüdyonun üretken AI harcamasının FinOps'u bende.",
    facts: {
      heading: "Kayıtlarda",
      items: [
        {
          term: "Çağrı başına",
          detail:
            "Her üretim deftere kendi maliyeti, modeli ve sahibiyle yazılıyor.",
        },
        {
          term: "Hayali maliyetler",
          detail:
            "Bir video modeli hiç faturalanmamış maliyetler kaydediyordu. Bulundu, düzeltildi.",
        },
        {
          term: "Denk",
          detail:
            "Defter, her satır açıklanana kadar sağlayıcı faturalarıyla karşılaştırılıyor.",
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
      "The Treasury: üretken AI harcamasının FinOps'u. Çağrı başına maliyet, faturayla denkleştirilen defter, harcama tavanları, bulunan hayali maliyetler.",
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
          { job: "#04", kind: "video", model: "model W", cents: 3600 },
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
          done: "Açıklanamayan bir şey kalmadı. Defter faturayla birebir tutuyor.",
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
      note: "Tutarlar, işler, modeller ve farkın büyüklüğü oyuncak. Gerçek olanlar: defter faturalarla denkleştiriliyor; bir modelin hayali maliyetleri bulunup düzeltildi.",
    },
  },
  loot: [
    {
      key: "l15",
      tier: "epic",
      icon: "treasury",
      en: {
        name: "Ledger of the Phantom Coin",
        value: "Phantom costs found in one model’s records, and struck out",
      },
      tr: {
        name: "Hayalet Sikkenin Defteri",
        value:
          "Bir modelin kayıtlarındaki hayali maliyetler bulundu ve silindi",
      },
    },
  ],
};
