import type { AddedQuest } from "./types";

export const guild: AddedQuest<"guild"> = {
  base: {
    key: "guild",
    icon: "guild",
    accent: "rose",
    demoKey: "guild",
  },
  en: {
    slug: "guild-hall",
    name: "The Guild Hall",
    location: "NativeMinds. n8n automation for HR, marketing and design",
    summary: "The paperwork of a whole company, moved by workflows.",
    headlineMetric: "Thousands screened by rule",
    bodyMd:
      "Not every useful automation makes ads. In the Guild Hall, n8n runs the work around them. A leave request started in Slack, went to the manager, then to HR, and landed in Airtable, the calendar and the daily leave report, until the company moved leave to its own in-house system. Job applications come in through a form and are screened by rule, and the ones that don’t fit get their reply without anyone spending an evening on them.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "91 nodes",
          detail:
            "One n8n flow for leave: Slack, manager, HR, then Airtable, the calendar and a daily report. The request travels without anyone chasing it.",
        },
        {
          term: "Thousands screened",
          detail:
            "Applications for the Product Manager and UA Manager roles, pre-screened by rule. The ones that didn’t fit got an automatic, polite reply; the rest reached a human.",
        },
        {
          term: "25+ workflows",
          detail:
            "In production on n8n: 450+ nodes, 12 reusable sub-workflows, 16+ services.",
        },
        {
          term: "Video matrix",
          detail:
            "Product × language × concept × voice, rendered from Creatomate templates with ElevenLabs voices. We measure which template wins; the best one clearly beat the rest.",
        },
      ],
    },
    builtWith: {
      heading: "Built with",
      items: ["n8n", "Slack", "Airtable", "Tally", "ClickUp", "Creatomate"],
    },
    seoTitle: null,
    seoDescription:
      "The Guild Hall: n8n automation for HR and marketing. A 91-node leave flow from Slack to HR, and thousands of job applications pre-screened by rule.",
    demoContent: {
      tabs: { leave: "Leave request", apps: "Applications" },
      leave: {
        heading: "Ask for a day off, then answer it yourself",
        text: "Send a request from Slack, then play both the manager and HR. The flow does the rest.",
        nodes: {
          slack: "Slack",
          manager: "Manager",
          hr: "HR",
          airtable: "Airtable",
          calendar: "Calendar",
          report: "Daily report",
        },
        graphLabel:
          "An n8n flow: Slack, then the manager, then HR, then Airtable, the calendar and the daily report.",
        graphCaption: "Six nodes from the real {n}-node flow.",
        request: "Can I take Friday off?",
        send: "Send it in Slack",
        approve: "Approve",
        decline: "Decline",
        again: "Ask again",
        asManager: "You are the manager:",
        asHr: "You are HR:",
        status: {
          idle: "Nothing in the queue. Send a request to start the flow.",
          toManager: "The request leaves Slack for the manager.",
          manager: "The manager has it. That is you: approve or decline.",
          toHr: "Approved by the manager. On to HR.",
          hr: "HR has it. That is you too.",
          toOut: "Approved by HR. Writing it down everywhere at once.",
          approved:
            "Approved in {time}. It is in Airtable, on the calendar and in the daily leave report.",
          declinedManager:
            "Declined by the manager after {time}. The flow stops there.",
          declinedHr: "Declined by HR after {time}. The flow stops there.",
        },
        yourTime: "Yours: {time}",
        realFlow:
          "The real flow does the same: manager, HR, then Airtable, the calendar and the report, without anyone chasing it.",
        nodeCount: 91,
        note: "The request and the people are made up. The 91 nodes are real.",
      },
      apps: {
        heading: "Applications, screened before anyone reads them",
        text: "Each application comes in through a form. A rule node checks it: the ones that fit go to a human, the rest are filtered and get their reply by email, automatically.",
        card: "Applicant #{n}",
        rulesHeading: "Rules (illustrative)",
        rules: [
          {
            label: "Experience fits the role",
            field: "Experience",
            pass: ["4 years", "6 years", "3 years", "8 years"],
            fail: ["1 year", "None listed"],
          },
          {
            label: "Required questions answered",
            field: "Questions",
            pass: ["All answered"],
            fail: ["Two skipped", "Left blank"],
          },
          {
            label: "Can work where the role is",
            field: "Location",
            pass: ["Fits", "Remote, fits"],
            fail: ["Does not fit"],
          },
        ],
        ok: "pass",
        no: "fail",
        human: "To a human",
        filtered: "Filtered + reply sent",
        next: "Next application",
        batch: "Run {n} more",
        again: "Start over",
        status: {
          idle: "The inbox is waiting. Run one application, or a batch.",
          passed:
            "Applicant #{n} passed every rule. A human will read this one.",
          filtered:
            "Applicant #{n} did not meet “{rule}”. Filtered, reply email sent.",
          full: "That is enough for a demo. Start over to run it again.",
        },
        split: "Filtered in this run: {pct} (toy odds: {odds}).",
        realRun:
          "The real inbox: thousands of applications pre-screened by rule. The ones that didn’t fit got a polite reply automatically; the rest reached a human.",
        toyFilterPct: 40,
        note: "The applicants, the rules and the odds are made up. The mechanism is real.",
      },
    },
  },
  tr: {
    slug: "guild-hall",
    name: "The Guild Hall",
    location: "NativeMinds. İK, pazarlama ve tasarım için n8n otomasyonu",
    summary: "Koca bir şirketin evrak işi, workflow'larla yürüyor.",
    headlineMetric: "Binlerce başvuru kuralla elendi",
    bodyMd:
      "Her işe yarar otomasyon reklam üretmez. Guild Hall'da n8n, reklamların etrafındaki işi yürütüyor. İzin talebi Slack'te başlıyor, önce yöneticiye, sonra İK'ya gidiyor, Airtable'a, takvime ve günlük izin raporuna düşüyordu; şirket sonradan izinleri kendi iç sistemine taşıdı. İş başvuruları bir formdan geliyor ve kurallara göre ön elemeden geçiyor; uymayanlar, kimse akşamını harcamadan cevabını alıyor.",
    facts: {
      heading: "Kayıtlarda",
      items: [
        {
          term: "91 node",
          detail:
            "İzin için tek bir n8n akışı: Slack, yönetici, İK, ardından Airtable, takvim ve günlük rapor. Talep, kimse peşinden koşmadan yolunu buluyor.",
        },
        {
          term: "Binlerce başvuru",
          detail:
            "Product Manager ve UA Manager ilanlarına gelen başvurular kurallarla ön elemeden geçti. Uymayanlara otomatik, kibar bir cevap gitti; gerisi bir insana ulaştı.",
        },
        {
          term: "25+ workflow",
          detail:
            "n8n'de production'da: 450+ node, 12 tekrar kullanılabilir sub-workflow, 16+ servis.",
        },
        {
          term: "Video matrisi",
          detail:
            "Ürün × dil × konsept × ses; Creatomate şablonları ve ElevenLabs sesleriyle render ediliyor. Hangi şablonun kazandığını ölçüyoruz; en iyisi diğerlerini açık ara geçti.",
        },
      ],
    },
    builtWith: {
      heading: "Kullanılanlar",
      items: ["n8n", "Slack", "Airtable", "Tally", "ClickUp", "Creatomate"],
    },
    seoTitle: null,
    seoDescription:
      "The Guild Hall: İK ve pazarlama için n8n otomasyonu. Slack'ten İK'ya 91 node'luk izin akışı; binlerce iş başvurusu kurallarla ön elemeden geçti.",
    demoContent: {
      tabs: { leave: "İzin talebi", apps: "Başvurular" },
      leave: {
        heading: "İzin iste, sonra kendin cevapla",
        text: "Slack'ten bir talep gönder, sonra hem yönetici hem İK ol. Gerisini akış halleder.",
        nodes: {
          slack: "Slack",
          manager: "Yönetici",
          hr: "İK",
          airtable: "Airtable",
          calendar: "Takvim",
          report: "Günlük rapor",
        },
        graphLabel:
          "Bir n8n akışı: Slack, ardından yönetici, ardından İK, sonra Airtable, takvim ve günlük rapor.",
        graphCaption: "Gerçek {n} node'luk akıştan altı node.",
        request: "Cuma günü izin alabilir miyim?",
        send: "Slack'ten gönder",
        approve: "Onayla",
        decline: "Reddet",
        again: "Tekrar iste",
        asManager: "Yönetici sensin:",
        asHr: "İK da sensin:",
        status: {
          idle: "Kuyruk boş. Akışı başlatmak için bir talep gönder.",
          toManager: "Talep Slack'ten yöneticiye gidiyor.",
          manager: "Talep yöneticide. Yani sende: onayla ya da reddet.",
          toHr: "Yönetici onayladı. Sıra İK'da.",
          hr: "Talep İK'da. Orası da sensin.",
          toOut: "İK onayladı. Her yere aynı anda yazılıyor.",
          approved:
            "{time} içinde onaylandı. Airtable'da, takvimde ve günlük izin raporunda.",
          declinedManager:
            "Yönetici {time} sonra reddetti. Akış orada duruyor.",
          declinedHr: "İK {time} sonra reddetti. Akış orada duruyor.",
        },
        yourTime: "Senin süren: {time}",
        realFlow:
          "Gerçek akış da aynısını yapıyor: yönetici, İK, ardından Airtable, takvim ve rapor; kimse peşinden koşmadan.",
        nodeCount: 91,
        note: "Talep ve kişiler uydurma. 91 node gerçek.",
      },
      apps: {
        heading: "Başvurular, kimse okumadan önce elemeden geçiyor",
        text: "Her başvuru bir formdan geliyor. Bir kural node'u kontrol ediyor: uyanlar bir insana gidiyor, uymayanlar eleniyor ve cevapları e-postayla otomatik gidiyor.",
        card: "Aday #{n}",
        rulesHeading: "Kurallar (örnek)",
        rules: [
          {
            label: "Deneyim role uygun",
            field: "Deneyim",
            pass: ["4 yıl", "6 yıl", "3 yıl", "8 yıl"],
            fail: ["1 yıl", "Belirtilmemiş"],
          },
          {
            label: "Zorunlu sorular cevaplanmış",
            field: "Sorular",
            pass: ["Hepsi cevaplı"],
            fail: ["İkisi boş", "Boş bırakılmış"],
          },
          {
            label: "Rolün lokasyonunda çalışabiliyor",
            field: "Lokasyon",
            pass: ["Uygun", "Remote, uygun"],
            fail: ["Uygun değil"],
          },
        ],
        ok: "geçti",
        no: "kaldı",
        human: "İnsana",
        filtered: "Elendi + cevap gitti",
        next: "Sonraki başvuru",
        batch: "{n} tane daha",
        again: "Baştan başla",
        status: {
          idle: "Gelen kutusu bekliyor. Tek bir başvuru ya da bir parti çalıştır.",
          passed: "Aday #{n} bütün kurallardan geçti. Bunu bir insan okuyacak.",
          filtered:
            "Aday #{n} “{rule}” kuralına takıldı. Elendi, cevap e-postası gitti.",
          full: "Demo için bu kadarı yeter. Tekrar çalıştırmak için baştan başla.",
        },
        split: "Bu turda elenen: {pct} (oyuncak oran: {odds}).",
        realRun:
          "Gerçek gelen kutusu: binlerce başvuru kurallarla ön elemeden geçti. Uymayanlara kibar bir cevap otomatik gitti; gerisi bir insana ulaştı.",
        toyFilterPct: 40,
        note: "Adaylar, kurallar ve oran uydurma. İşleyiş gerçek.",
      },
    },
  },
  loot: [
    {
      key: "l17",
      tier: "rare",
      icon: "guild",
      en: {
        name: "Seal of the Guild",
        value: "A leave flow nobody chases, thousands of applications screened",
      },
      tr: {
        name: "Lonca Mührü",
        value:
          "Kimsenin kovalamadığı bir izin akışı, ön elemeden geçen binlerce başvuru",
      },
    },
  ],
};
