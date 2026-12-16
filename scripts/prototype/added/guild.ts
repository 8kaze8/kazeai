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
    headlineMetric: "2,200+ applications screened",
    bodyMd:
      "Not every useful automation makes ads. In the Guild Hall, n8n runs the work around them. A leave request started in Slack, went to the manager, then to HR, and landed in Airtable, the calendar and the daily leave report, until the company moved leave to its own in-house system. Job applications come in through a form and are screened by rule, and the ones that don’t fit get their reply without anyone spending an evening on them.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "373 requests",
          detail:
            "Leave requests handled by a 91-node n8n flow: Slack, manager, HR, then Airtable, the calendar and a daily report. 96% approved.",
        },
        {
          term: "~1 hour",
          detail:
            "Median time to a decision. 74% were settled within 24 hours.",
        },
        {
          term: "~4.5×",
          detail:
            "Growth in monthly requests as the company grew: from about 11 to 51 at the peak.",
        },
        {
          term: "2,219 applications",
          detail:
            "Screened automatically for the Product Manager and UA Manager roles. 1,165 (52%) filtered out by rule with an automatic reply, 1,054 passed to a human.",
        },
        {
          term: "~110–185 h",
          detail:
            "Of reading applications saved. An estimate, at 3–5 minutes each.",
        },
        {
          term: "25+ workflows",
          detail:
            "In production on n8n: 450+ nodes, 12 reusable sub-workflows, 16+ services, across 12 products.",
        },
        {
          term: "1.93x ROAS",
          detail:
            "The best template in a product × language × concept × voice video matrix: 54 Creatomate templates, 33 ElevenLabs voices, 11 languages.",
        },
      ],
    },
    builtWith: {
      heading: "Built with",
      items: ["n8n", "Slack", "Airtable", "Tally", "ClickUp", "Creatomate"],
    },
    seoTitle: null,
    seoDescription:
      "The Guild Hall: n8n automation for HR and marketing. 373 leave requests settled in ~1 hour (median); 2,200+ job applications screened.",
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
        realMedian: "Real median: ~{time}",
        realStats:
          "{requests} real requests, {approved} approved, {within} settled within 24 hours.",
        nodeCount: 91,
        requests: 373,
        approvedPct: 96,
        medianMinutes: 60,
        within24Pct: 74,
        note: "The request and the people are made up. The counts are real.",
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
        split: "Filtered in this run: {pct} (real: {real}).",
        realTotals:
          "The real run: {total} applications, {filtered} filtered, {emails} reply emails sent, {human} passed to a human.",
        saved: "About {min}–{max} hours of reading saved (an estimate).",
        total: 2219,
        filteredCount: 1165,
        emails: 1150,
        humanCount: 1054,
        hoursMin: 110,
        hoursMax: 185,
        note: "The applicants and the rules are made up. The counts are real.",
      },
    },
  },
  tr: {
    slug: "guild-hall",
    name: "The Guild Hall",
    location: "NativeMinds. İK, pazarlama ve tasarım için n8n otomasyonu",
    summary: "Koca bir şirketin evrak işi, workflow'larla yürüyor.",
    headlineMetric: "2.200+ başvuru elendi",
    bodyMd:
      "Her işe yarar otomasyon reklam üretmez. Guild Hall'da n8n, reklamların etrafındaki işi yürütüyor. İzin talebi Slack'te başlıyor, önce yöneticiye, sonra İK'ya gidiyor, Airtable'a, takvime ve günlük izin raporuna düşüyordu; şirket izni sonradan kendi iç sistemine taşıdı. İş başvuruları bir formdan geliyor ve kurallara göre ön elemeden geçiyor; uymayanlar, kimse akşamını harcamadan cevabını alıyor.",
    facts: {
      heading: "Kayıtlarda",
      items: [
        {
          term: "373 talep",
          detail:
            "91 node'luk bir n8n akışının işlediği izin talebi: Slack, yönetici, İK, ardından Airtable, takvim ve günlük rapor. %96'sı onaylandı.",
        },
        {
          term: "~1 saat",
          detail:
            "Sonuçlanma süresi, medyan. Taleplerin %74'ü 24 saat içinde sonuçlandı.",
        },
        {
          term: "~4,5×",
          detail:
            "Şirket büyüdükçe aylık talepteki artış: ayda yaklaşık 11'den zirvede 51'e.",
        },
        {
          term: "2.219 başvuru",
          detail:
            "Product Manager ve UA Manager ilanları için otomatik ön elemeden geçti. 1.165'i (%52) kurallara göre elendi ve cevabı otomatik gitti; 1.054'ü bir insana ulaştı.",
        },
        {
          term: "~110–185 saat",
          detail:
            "Başvuru okumaktan kurtulan zaman. Tahmini, başvuru başına 3–5 dakikayla.",
        },
        {
          term: "25+ workflow",
          detail:
            "n8n'de production'da: 450+ node, 12 tekrar kullanılabilir sub-workflow, 16+ servis, 12 üründe.",
        },
        {
          term: "1.93x ROAS",
          detail:
            "Ürün × dil × konsept × ses video matrisindeki en iyi şablon: 54 Creatomate şablonu, 33 ElevenLabs sesi, 11 dil.",
        },
      ],
    },
    builtWith: {
      heading: "Kullanılanlar",
      items: ["n8n", "Slack", "Airtable", "Tally", "ClickUp", "Creatomate"],
    },
    seoTitle: null,
    seoDescription:
      "The Guild Hall: İK ve pazarlama için n8n otomasyonu. 373 izin talebi medyan ~1 saatte sonuçlandı; 2.200+ iş başvurusu ön elemeden geçti.",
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
        realMedian: "Gerçek medyan: ~{time}",
        realStats:
          "{requests} gerçek talep. Onay oranı {approved}; 24 saat içinde sonuçlanan {within}.",
        nodeCount: 91,
        requests: 373,
        approvedPct: 96,
        medianMinutes: 60,
        within24Pct: 74,
        note: "Talep ve kişiler uydurma. Sayılar gerçek.",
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
        split: "Bu turda elenen: {pct} (gerçekte: {real}).",
        realTotals:
          "Gerçek tur: {total} başvuru, {filtered} elendi, {emails} cevap e-postası gitti, {human} bir insana ulaştı.",
        saved: "Yaklaşık {min}–{max} saatlik okuma kurtuldu (tahmini).",
        total: 2219,
        filteredCount: 1165,
        emails: 1150,
        humanCount: 1054,
        hoursMin: 110,
        hoursMax: 185,
        note: "Adaylar ve kurallar uydurma. Sayılar gerçek.",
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
        value: "373 leave requests, 2,200+ applications screened",
      },
      tr: {
        name: "Lonca Mührü",
        value: "373 izin talebi, 2.200+ başvuru ön elemeden geçti",
      },
    },
  ],
};
