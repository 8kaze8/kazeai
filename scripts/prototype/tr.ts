/**
 * Turkish. Written by hand, not machine-translated: natural Turkish for a
 * Turkish developer audience, same jokes, same facts, nothing added.
 *
 * Kept in English on purpose: quest names (game vocabulary), "loot", Alba,
 * product and company names, job titles, terminal commands and code,
 * metrics' units where the dev world says them in English (pipeline, agent,
 * workflow, server). The motto is
 * Turkish in its own words ("Aklı Üründe, Eli Kodda."), not translated.
 */
import type { Block } from "@/content/blocks";
import type { DemoContent, DemoKey } from "@/content/demo";
import type { LinkTranslation } from "@/content/link";
import type { LootTranslation } from "@/content/loot";
import type { PostTranslation } from "@/content/post";
import type { ProfileTranslation } from "@/content/profile";
import type { QuestTranslationFields } from "@/content/quest";
import type { SkillTranslation } from "@/content/skill";
import type { TimelineEntryTranslation } from "@/content/timeline";
import type { PrototypeBlockKey } from "./added/types";
import { BLOG_FILE, PUBLISHED_AT, readBlogPost } from "./en";

const pub = { publishedAt: PUBLISHED_AT };

type QuestTr<K extends DemoKey> = QuestTranslationFields & {
  demoContent: DemoContent<K>;
};

type PrototypeQuest = Extract<
  DemoKey,
  "forge" | "dna" | "mcp" | "watch" | "leanbot" | "mimario" | "social" | "medi"
>;

const noSeo = { seoTitle: null, seoDescription: null };

export const tr: {
  profile: ProfileTranslation;
  links: Record<string, LinkTranslation>;
  /** The prototype's quests (the added ones carry their Turkish in added/). */
  quests: { [K in PrototypeQuest]: QuestTr<K> };
  loot: Record<string, LootTranslation>;
  timeline: Record<string, TimelineEntryTranslation>;
  skills: Record<string, SkillTranslation>;
  posts: Record<string, PostTranslation>;
  blocks: { [K in PrototypeBlockKey]: Block<K> };
} = {
  profile: {
    name: "Kadir Zeyrek (Kaze)",
    shortName: "Kaze",
    role: "Creative Technologist & MarTech AI Engineer",
    motto: "Aklı Üründe, Eli Kodda.",
    mottoLines: ["Aklı Üründe,", "Eli", "Kodda."],
    tagline:
      "Agentic AI, LLM agent'ları, MCP. Reklam kreatifinden kampanya lansmanına AI pipeline'ları.",
    intro:
      "Creative Technologist & MarTech AI Engineer. Uygulama stüdyosu NativeMinds'ta bir marka portföyü için kreatiften lansmana AI pipeline'ları kuruyorum. Kedinin adı Alba. Buraya ilk o geldi.",
    seoTitle: "Kadir Zeyrek · Creative Technologist & MarTech AI Engineer",
    seoDescription:
      "Kadir Zeyrek (Kaze), Creative Technologist & MarTech AI Engineer. Uygulama stüdyosu NativeMinds'ta kreatiften lansmana AI pipeline'ları kuruyorum.",
    ...pub,
  },

  links: {
    email: { label: "E-posta", text: "hey@kazeai.dev", ...pub },
    linkedin: {
      label: "LinkedIn",
      text: "linkedin.com/in/kadir-zeyrek",
      ...pub,
    },
    github: { label: "GitHub", text: "github.com/8kaze8", ...pub },
    cv: { label: "CV (PDF)", text: "cv.pdf", ...pub },
  },

  quests: {
    forge: {
      slug: "creative-factory",
      name: "The Creative Factory",
      location: "NativeMinds. Aralık 2025'ten beri aktif",
      summary: "İçeri bir brief girer. Dışarı bitmiş reklamlar çıkar.",
      headlineMetric: "Ayda binlerce AI kreatif",
      bodyMd:
        "NativeMinds, marka ve ürünlerden oluşan bir portföyü olan bir uygulama stüdyosu. En bilineni kitUP'ın 37 milyondan fazla kullanıcısı var ve hepsinin 20'den fazla dilde bolca reklama ihtiyacı var. Bir brief alıp günün her saati bitmiş video ve statik kreatif çıkaran şirket içi Marketing OS'in co-lead engineer'ıyım.",
      facts: {
        heading: "Gerçek olan",
        items: [
          {
            term: "Kat kat",
            detail:
              "Fabrika çalışmaya başlayınca aylık kreatif üretiminin büyümesi; sıkı tanımla, yalnızca gerçekten test edilenler sayılınca da.",
          },
          {
            term: "Dakikalar",
            detail:
              "Brief'ten bitmiş statik reklama. Hikâyeli bir video bir saatin altında.",
          },
          {
            term: "Durable pipeline'lar",
            detail:
              "Kaldığı yerden devam edebilen production pipeline filosu: düşen bir koşu baştan değil, durduğu yerden başlıyor.",
          },
          {
            term: "Neredeyse kusursuz",
            detail:
              "Koşu başarısı: 2026 baharında aksak, Kasım'a gelindiğinde neredeyse kusursuz.",
          },
          {
            term: "Çağrı başına",
            detail:
              "Her üretim kendi maliyetini taşıyor; defter faturalarla denkleştiriliyor.",
          },
        ],
      },
      builtWith: null,
      ...noSeo,
      ...pub,
      demoContent: {
        pipeline: {
          heading: "Adım adım bir tane yap",
          stages: [
            {
              name: "Brief",
              description:
                "Bir tasarımcı ya da user acquisition (UA) yöneticisi reklamı sohbette anlatır. Arayüz o sohbetin ta kendisi.",
              result: "brief.md kaydedildi",
            },
            {
              name: "Üret",
              description:
                "Pipeline'lar brief'i fal.ai, Gemini ve ElevenLabs ile bitmiş video ve statik reklamlara dönüştürür. Tasarımcılar aynı modellere sohbetten, beş MCP server üzerinden ulaşır.",
              result: "kreatif render edildi",
            },
            {
              name: "Kontrol et",
              description:
                "Marka kuralları ve uyumluluk pipeline'ın bir parçası; reklam daha kimse görmeden çizginin içinde kalır.",
              result: "kurallardan geçti",
            },
            {
              name: "Etiketle",
              description:
                "Creative DNA sonucu 14 katmanda, 565 etiket arasından seçerek etiketler; okumayı Gemini yapar.",
              result: "DNA eklendi",
            },
            {
              name: "Yayınla",
              description:
                "Meta ve TikTok'a API'leri üzerinden yükle ve yayınla; yine aynı sohbetten.",
              result: "iki yükleme onaylandı",
            },
            {
              name: "Oku",
              description:
                "Performans agent'ları kampanya verisini okur, kazananları seçer ve kreatif yorgunluğunu yakalar. Sonra sıradaki brief'in vakti gelir.",
              result: "rapor gönderildi",
            },
          ],
          log: {
            ready: "Hazır. Gerçeğin oyuncak bir modeli.",
            running: "Adım {n}/{total}: {stage}…",
            done: "✓ {result}. Checkpoint {n} yazıldı.",
            killed: "Süreç {n}. adımda öldürüldü.",
            resumed:
              "Yeniden ayakta. Checkpoint {n} bulundu, 1–{n}. adımlar tekrar çalışmıyor.",
            resumedFresh: "Yeniden ayakta. Hiçbir şey kaybolmadı.",
            newBrief: "Yeni bir brief. Hazır.",
          },
          controls: {
            run: "{n}. adımı çalıştır",
            runRest: "Kalanını çalıştır",
            pull: "Fişi çek",
            startOver: "Baştan başla",
          },
          canvas: {
            label: "Pipeline'ın adım adım kurduğu reklam",
            briefTitle: "BRIEF",
            briefProduct: "Ürün: {product}",
            briefHook: "Hook: {hook}",
            briefTalent: "Oyuncu: kedi",
            briefMood: "Hava: kendinden emin",
            platforms: ["Meta", "TikTok", "Google"],
            noSignal: "sinyal yok",
          },
          roadName: "Kreatif pipeline'ı",
        },
        library: {
          heading: "Soru sorabileceğin bir kütüphane",
          text: "Her reklamın etiketi olunca “elimizde ne var?” sorusu bir filtreye dönüşür. Bu on iki tanesi oyuncak. Gerçek kütüphanede on binlercesi var.",
          count: "{n}/{total}",
          empty: "0/{total}. O reklamı henüz kimse yapmamış. Bu da bir cevap.",
          adLabel: "Oyuncak reklam {n}: {product}, hook: {hook}",
        },
        beforeAfter: {
          heading: "Önce ve sonra",
          text: "Önce ile sonra arasında geçmek için bir karta dokun.",
          before: "Önce",
          after: "Sonra",
          captionFormat: "{state}. {caption}.",
          cards: [
            {
              key: "runs",
              label: "Başarısız pipeline koşuları",
              before: {
                value: "Aksak",
                caption: "2026 baharı. Noktalar oyuncak, gerçek sayı değil",
              },
              after: {
                value: "Neredeyse kusursuz",
                caption: "Kasım 2026. Noktalar oyuncak, gerçek sayı değil",
              },
              scale: { kind: "dots", total: 1000, before: 200, after: 10 },
            },
            {
              key: "dash",
              label: "Dashboard açılış süresi",
              before: { value: "9 sn", caption: "Bir yudum kahvelik süre" },
              after: { value: "0,7 sn", caption: "Kahveye vakit yok" },
              scale: { kind: "bar", beforeSeconds: 9, afterSeconds: 0.7 },
            },
            {
              key: "made",
              label: "Ayda üretilen kreatif",
              before: {
                value: "Başlangıç",
                caption: "Fabrikadan önce. Noktalar oyuncak, gerçek sayı değil",
              },
              after: {
                value: "Kat kat",
                caption: "Kasım 2026. Noktalar oyuncak, gerçek sayı değil",
              },
              scale: { kind: "dots", total: 50, before: 10, after: 50 },
            },
          ],
        },
        fatigue: {
          heading: "Reklamlar yorulur",
          text: "İnsanlar bir reklamı görür, sonra yine görür, sonra tıklamayı bırakır. Performans agent'ları o anı kollar.",
          label: "Tek bir reklamın 30 günlük temsili tıklama oranı",
          day: "Gün {n}",
          fresh: "Agent: taze. Dokunma.",
          past: "Agent: en iyi günleri geride ama hâlâ yerini hak ediyor.",
          tired: "Agent: bu yoruldu. Yeni bir kreatifin vakti.",
          swap: "Yeni bir kreatif koy",
          note: "Kreatif yorgunluğunun temsili bir çizimi; kampanya verisi değil.",
        },
        platforms: {
          heading: "Bir reklam, üç ön kapı",
          text: "Her platform kendi şeklini ister.",
          items: [
            { name: "Meta", format: "4:5" },
            { name: "TikTok", format: "9:16" },
            { name: "Google Ads", format: "16:9" },
          ],
          label: "Aynı oyuncak reklam, {format} formatında",
        },
        related: [
          { label: "Kendi reklamını yap", target: "adforge" },
          { label: "The C‘ad’apult", target: "catapult" },
          { label: "Creative DNA", target: "dna" },
          { label: "The Babel Gate", target: "babel" },
        ],
      },
    },

    dna: {
      slug: "creative-dna",
      name: "Creative DNA",
      location: "NativeMinds",
      summary: "Bir makineye reklamın neden işe yaradığını öğretmek.",
      headlineMetric: "14 katman, 565 etiket",
      bodyMd:
        "“Bu reklam işliyor” demek, nedenini söyleyemedikçe bir işe yaramaz. Creative DNA her kreatifi, 565 etiketlik bir taksonomiden 6 süper katmanda toplanan 14 katmanda etiketliyor; her gece bir agent yenilerini etiketliyor. Sonra soru ilginçleşiyor: hangi katmanlar kazandırıyor, hangi kombinasyonlar birlikte kazanıyor?",
      facts: {
        heading: "Şimdiye kadar",
        items: [
          {
            term: "Her kreatif",
            detail:
              "Şimdiye kadar on binlercesi etiketlendi; her gece bir agent yenilerini etiketliyor.",
          },
          {
            term: "14 / 6",
            detail: "Katman / süper katman; 565 etiketlik bir taksonomiden.",
          },
          {
            term: "Kombinasyonlar",
            detail:
              "Hangi katmanların, hangi kombinasyonların birlikte kazandığını ölçüyoruz. İlişki, nedensellik değil: ürünler karışık ve yalnızca hüküm almış kreatifler sayılıyor.",
          },
          {
            term: "Gemini",
            detail: "Her görseli ve videoyu okuyup etiketleri dolduruyor.",
          },
        ],
      },
      builtWith: null,
      ...noSeo,
      ...pub,
      demoContent: {
        scan: {
          heading: "Birini tara",
          text: "Bu oyuncak tarayıcı kodla çizilmiş bir reklamı okuyor, o yüzden etiketlerini doğrulamak kolay. Kanıtı görmek için bir etikete dokun.",
          scan: "Bu reklamı tara",
          another: "Başka bir reklam",
          empty: "Henüz etiket yok.",
          canvasLabel: "Taranacak oyuncak bir reklam",
        },
        heatmap: {
          heading: "565 etiketin hepsi, her biri bir kare",
          caption: "Parmağını üzerlerinde gezdir. Hoşlarına gidiyor.",
          label:
            "Taksonomideki her etiket için bir tane olmak üzere 565 küçük kare",
          squares: 565,
        },
        cost: {
          heading: "Bir reklam kütüphanesini okumanın maliyeti ne?",
          label: "Etiketlenecek video: {n}",
          output: "≈ {cost} $",
          note: "Video başına 0,10 $'lık oyuncak bir fiyatla. Gerçeği defterde kalıyor.",
          perVideoUsd: 0.1,
          min: 500,
          max: 50000,
          step: 500,
          initial: 10000,
        },
      },
    },

    mcp: {
      slug: "summoning-circle",
      name: "The Summoning Circle",
      location: "NativeMinds. MCP üzerinden şirket Knowledge Base'i",
      summary: "Her çalışanın Claude'u, pazarlama sistemine bağlı.",
      headlineMetric: "Bütün Marketing OS, Claude'da",
      bodyMd:
        "Her çalışan kendi Claude'unu MCP üzerinden şirketin Knowledge Base'ine bağlıyor. Admini olarak Marketing OS'in her yeteneğini oraya açtım: reklam açmak, kural değiştirmek, kreatif yüklemek, rakip taramak. Her yazma işlemi plan, insan onayı ve uygulama sırasıyla ilerliyor; yedi gün içinde geri alınabiliyor. Yanında da tasarımcılar için Cloudflare Workers üzerinde kurduğum beş MCP server çalışıyor.",
      facts: {
        heading: "Kullanımda",
        items: [
          {
            term: "Her yetenek",
            detail:
              "Marketing OS'in her yeteneği, araç olarak Knowledge Base'e açık.",
          },
          {
            term: "Sohbetle",
            detail:
              "Claude'la konuşarak yapılan reklam açılışları ve UA ekibinin bütçe ya da durum değişiklikleri.",
          },
          {
            term: "Plan → uygula",
            detail:
              "Her yazma işlemi planlanıyor, bir insan onaylıyor, sonra uygulanıyor. Şirket standartları, sahibi olduğum skill'ler olarak geliyor.",
          },
          {
            term: "7 gün",
            detail:
              "Her yazma işlemini geri alma süresi. Yetkiler rol bazlı, her işlem kişi bazında kayıtlı.",
          },
          {
            term: "5 server",
            detail:
              "Tasarımcılar için Cloudflare Workers üzerinde MCP server'ları: fal.ai, Gemini, ElevenLabs, MiniMax, Pixabay. fal.ai olanında kişiye özel endpoint'ler, günlük bütçe limitleri, kill-switch ve sızıntı tespiti var.",
          },
        ],
      },
      builtWith: null,
      ...noSeo,
      ...pub,
      demoContent: {
        heading: "Birini çağır. Ya da beşini birden.",
        note: "Bir gösteri. Büyüler uydurma, server'lar değil.",
        center: "sohbet",
        servers: [
          {
            name: "fal.ai",
            role: "Görsel ve video",
            spell: "generate_video → bir kedi, bir ay, dört saniye",
          },
          {
            name: "Gemini",
            role: "Gördüğünü okuyan",
            spell: "read_creative → hook, tempo, palet, oyuncu",
          },
          {
            name: "ElevenLabs",
            role: "Sesler",
            spell: "speak → “Kap hiç dolu değildi.”",
          },
          {
            name: "MiniMax",
            role: "Daha fazla hareket",
            spell: "generate_clip → kuyruk, ağır bir savuruş",
          },
          {
            name: "Pixabay",
            role: "Stok görüntü",
            spell: "search → “mutfak, gece, boş mama kabı”",
          },
        ],
        callLabel: "Çağır: {name}",
        console: {
          idle: "Bir server'a dokun.",
          ask: "“{role}, lütfen.”",
          line: "{name}: {spell}",
          done: "✓ tamam",
          wholeAsk: "“Dolu bir mama kabı için reklam. Dramatik olsun.”",
          wholeDone: "✓ bir reklam, beş server, sıfır sekme",
        },
        whole: "Koca bir reklam yap",
        wholeOrder: [4, 0, 3, 2, 1],
        roadName: "Çağrılan server'lar",
      },
    },

    watch: {
      slug: "watchtower",
      name: "The Watchtower",
      location: "NativeMinds. 15 dakikada bir performans kuralları",
      summary: "Rakamları on beş dakikada bir okuyan bir agent.",
      headlineMetric: "15 dakikada bir kural kontrolü",
      bodyMd:
        "Nöbetçi on beş dakikada bir her reklam setinin ve kampanyanın metriklerini okuyor, kurallarla karşılaştırıyor; durduruyor, ölçekliyor ya da haber veriyor. UA ekibi bu kuralları Claude'la konuşarak yazıyor: plan, onay, uygula, gerekirse geri al. Otomasyon kazananı korur, fırsatı önerir; bütçeye yine bir insan karar verir.",
      facts: {
        heading: "Kayıtlarda",
        items: [
          {
            term: "15 dakikada bir",
            detail: "Nöbetçi çalışır: oku, karar ver, kaydet, uygula.",
          },
          {
            term: "Binlerce",
            detail:
              "Birçok reklam hesabında yönettiği reklam seti ve kampanya.",
          },
          {
            term: "5 emniyet",
            detail:
              "Kill-switch, gölge mod, aksiyon tavanı, kazanan koruması ve döngü freni.",
          },
          {
            term: "6 saatte bir",
            detail:
              "Bir hüküm motoru kütüphanedeki her kreatifi yeniden puanlıyor.",
          },
          {
            term: "9 sn → 0,7 sn",
            detail: "Dashboard açılış süresi.",
          },
        ],
      },
      builtWith: null,
      ...noSeo,
      ...pub,
      demoContent: {
        sentinel: {
          heading: "Nöbetçinin turu",
          text: "Sekiz reklam seti, üç kural, beş emniyet. Nöbetçiyi çalıştır: okur, karar verir, kaydeder, ancak ondan sonra uygular.",
          money: "{n} $",
          ratio: "{n}×",
          decimal: ",",
          target: { cpa: 10, roas: 1, label: "Hedef: CPA {cpa}, ROAS {roas}" },
          rules: {
            heading: "Kurallar, düz Türkçeyle",
            pause: "CPA > {cpa} VE harcama > {spend} İSE durdur",
            scale: "ROAS > {roas} İSE bütçeye +%20 öner",
            notify: "CPA > {cpa} VEYA ROAS < {roas} İSE haber ver",
          },
          cap: 2,
          sets: [
            { name: "Set A", cpa: 8, roas: 1.3, spend: 40, winner: false },
            { name: "Set B", cpa: 6, roas: 1.9, spend: 60, winner: false },
            { name: "Set C", cpa: 16, roas: 0.6, spend: 45, winner: false },
            { name: "Set D", cpa: 14, roas: 0.8, spend: 12, winner: false },
            { name: "Set E", cpa: 19, roas: 0.5, spend: 38, winner: false },
            { name: "Set F", cpa: 13, roas: 1.7, spend: 70, winner: true },
            { name: "Set G", cpa: 12, roas: 0.9, spend: 26, winner: false },
            { name: "Set H", cpa: 9, roas: 1.1, spend: 30, winner: false },
          ],
          boardLabel:
            "Sekiz örnek reklam seti ve Nöbetçinin her biri için kararı",
          columns: {
            set: "Set",
            cpa: "CPA",
            roas: "ROAS",
            spend: "Harcama",
            verdict: "Karar",
          },
          winner: "kazanan",
          verdicts: {
            ok: { tag: "Tamam", log: "hiçbir kural tutmadı" },
            pause: {
              tag: "Durduruldu",
              log: "durduruldu: CPA hedefin, harcama hedefin 2 katının üstünde",
            },
            scale: {
              tag: "+%20 öneri",
              log: "bütçeye +%20 önerildi. Onayı bir insan verir.",
            },
            notify: {
              tag: "Haber verildi",
              log: "hedefin üstünde ama karar için harcama az: ekibe haber verildi",
            },
            protected: {
              tag: "Korundu",
              log: "durdurma kuralı tuttu ama bu bir kazanan: açık kaldı, ekibe haber verildi",
            },
            capped: {
              tag: "Tavan: bekliyor",
              log: "durdurma kuralı tuttu ama aksiyon tavanı doldu: sonraki turu bekliyor",
            },
            braked: {
              tag: "Frenlendi",
              log: "kural yine tuttu ama son turda değişti: döngü freni tutuyor",
            },
            paused: { tag: "Durduruldu", log: "durdurulmuş kalıyor" },
            pending: {
              tag: "İnsan bekleniyor",
              log: "öneri hâlâ bir insanın onayını bekliyor",
            },
            approved: {
              tag: "+%20 onaylandı",
              log: "bir insan bütçeye +%20'yi onayladı",
            },
          },
          shadow: {
            pause: {
              tag: "Durdururdu",
              log: "gölge mod: durdururdu. Hiçbir şeye dokunulmadı.",
            },
            scale: {
              tag: "Önerirdi",
              log: "gölge mod: bütçeye +%20 önerirdi",
            },
          },
          steps: ["Oku", "Karar ver", "Kaydet", "Uygula"],
          clock: {
            start: 540,
            every: 15,
            label: "Nöbetçi saati",
            next: "sonraki tur {time}",
          },
          controls: {
            run: "Nöbetçiyi çalıştır",
            auto: "15 dakikada bir, hızlı",
            shadow: "Gölge mod",
            kill: "Kill-switch",
            reset: "Tahtayı sıfırla",
            approve: "{set} için +%20'yi onayla",
          },
          status: {
            idle: "Sekiz set yayında. Henüz hiçbir şey okunmadı.",
            reading: "CPA, ROAS ve harcama okunuyor…",
            deciding: "Her set kurallarla karşılaştırılıyor…",
            logging: "Her karar tur kaydına yazılıyor…",
            acting: "Emniyetlerin izin verdiği uygulanıyor…",
            done: "{time} turu kaydedildi. Durdurulan: {n}.",
            shadow:
              "{time} gölge turu kaydedildi. Durdurulacak olan: {n}. Hiçbir şey değişmedi.",
            killed:
              "{time}: kill-switch açık. Hiçbir şey okunmadı, hiçbir şeye dokunulmadı.",
            approved: "Bir insan {set} için +%20'yi onayladı.",
            reset: "Tahta sıfırlandı. Her şey yeniden yayında.",
          },
          log: {
            heading: "Tur kaydı",
            empty: "Boş. Nöbetçiyi çalıştır.",
            run: "{time} · {n} set okundu",
            line: "{time} · {set}: {what}",
            killed: "{time} · kill-switch açık, tur atlandı",
          },
          note: "Setler, rakamlar ve 2'lik tavan örnek. 15 dakikalık tempo, dört adım ve beş emniyet gerçek.",
        },
        race: {
          heading: "Dashboard açılışı, gerçek hızında",
          before: { label: "Önce", value: "9 sn", seconds: 9 },
          after: { label: "Sonra", value: "0,7 sn", seconds: 0.7 },
          button: "Yarıştır",
        },
      },
    },

    leanbot: {
      slug: "leanbot",
      name: "LeanBot",
      location: "OBK Automation, 2025",
      summary: "Birkaç agent'lı e-ticaret desteği.",
      headlineMetric: "12 saatten 3 saniyeye",
      bodyMd:
        "E-ticaret için çoklu agent'lı bir destek sistemi; OBK Automation'da AI Product Manager'ken geliştirdim. Oradaki 11 AI otomasyon projesinden biriydi.",
      facts: {
        heading: "Kayıtlarda",
        items: [
          { term: "12 sa → 3 sn", detail: "Yanıt süresi" },
          { term: "11", detail: "OBK Automation'daki AI otomasyon projesi" },
          {
            term: "4,3 / 5",
            detail: "Doğruluk; LLM-as-a-judge QA ile puanlandı",
          },
        ],
      },
      builtWith: {
        heading: "Neyle yapıldı",
        items: [
          "Next.js generative UI",
          "n8n + Gemini 2.5 Flash",
          "Supabase pgvector",
          "Cohere reranking'li hibrit arama",
        ],
      },
      ...noSeo,
      ...pub,
      demoContent: {
        heading: "Aynı soruyu iki kez sor",
        questions: [
          {
            question: "Siparişim nerede?",
            answer: "Yolda. Kargoyu kontrol ettim, takip bağlantısı burada.",
          },
          {
            question: "İade edebilir miyim?",
            answer: "Evet. İadeyi başlattım ve etiketi sana gönderdim.",
          },
          {
            question: "Kedi bedeni var mı?",
            answer: "Kutuda geliyor. Tecrübemize göre bu, kedi bedeni demek.",
          },
        ],
        before: "Önce",
        after: "LeanBot ile",
        idle: "İki sayaç da gerçek hızında işliyor. Soldaki için yanına bir kitap al.",
        answered: "Sağ: yanıtlandı. Sol: beklemekte özgürsün.",
        timer: {
          left: "{time} kaldı",
          seconds: "{s} sn",
          done: "yanıtlandı",
          beforeSeconds: 43200,
          afterSeconds: 3,
        },
      },
    },

    mimario: {
      slug: "mimario",
      name: "Mimario",
      location: "Proje",
      summary: "Yapı yönetmeliğine bir soru sor.",
      headlineMetric: "RAG",
      bodyMd:
        "Yapı yönetmelikleri uzundur ve cevap hep başka bir sayfadadır. Mimario bir RAG asistanı: sade bir dille sor, yönetmeliğin geçerli kısmını al.",
      facts: null,
      builtWith: {
        heading: "Neyle yapıldı",
        items: [
          "Supabase pgvector",
          "Hibrit arama",
          "LangChain (OpenAI, Gemini, Cohere)",
          "RBAC'li JWT kimlik doğrulama",
        ],
      },
      ...noSeo,
      ...pub,
      demoContent: {
        heading: "Rafa sor",
        questions: [
          {
            question: "Bu koridor ne kadar geniş olabilir?",
            pages: [7, 18, 29],
            answer: 18,
          },
          {
            question: "İkinci bir merdivene ihtiyacım var mı?",
            pages: [4, 23, 32],
            answer: 23,
          },
          {
            question: "Kedinin penceresi olabilir mi?",
            pages: [12, 13, 36],
            answer: 13,
          },
        ],
        pageCount: 40,
        canvasLabel: "Taranan bir kural kitabının sayfaları",
        console: {
          idle: "Kırk sayfa, dizin yok.",
          retrieve:
            "ara: aynı kelimeleri değil, aynı anlamı taşıyan pasajlar aranıyor",
          found: "bulundu: sayfa {pages}",
          read: "okundu: bu soruya sayfa {page} uyuyor",
          answer:
            "cevap: sade bir dille, kontrol edebilesin diye sayfa numarasıyla birlikte",
        },
        note: "Sayfalar birer çizim. Gerçek cevaplar gerçek yönetmeliği ister; bu demo cevabı nasıl aradığını gösterip orada duruyor.",
      },
    },

    social: {
      slug: "social-media-agent",
      name: "Social Media Agent",
      location: "Proje",
      summary: "Telegram'dan yönettiğin bir içerik ekibi.",
      headlineMetric: "Çoklu agent",
      bodyMd:
        "Birkaç agent'tan oluşan, tamamen Telegram'dan yönetilen bir içerik sistemi. Ona bir iş arkadaşına yazar gibi yazıyorsun, hazırladığı taslağı onaylıyorsun, o da Instagram ve LinkedIn'de paylaşıyor.",
      facts: null,
      builtWith: {
        heading: "Neyle yapıldı",
        items: [
          "Telegram",
          "n8n",
          "OpenRouter",
          "Replicate",
          "Meta Graph API",
          "LinkedIn API",
        ],
      },
      ...noSeo,
      ...pub,
      demoContent: {
        heading: "Yaz ona",
        chatTitle: "İçerik ekibi",
        opener: "Bugün ne paylaşıyoruz?",
        commands: {
          idea: "/idea",
          draft: "/draft",
          image: "/image",
          schedule: "/schedule",
        },
        typing: "yazıyor…",
        ideas: [
          {
            idea: "“Bu hafta masadan ittiğim şeyler.” On bir slayt.",
            draft: "“Geldiğimde zaten öyleydi. Bir flood.”",
          },
          {
            idea: "“Bir günüm.” On altı saati şekerleme.",
            draft:
              "“08:00 şekerleme. 12:00 daha büyük şekerleme. İstikrar her şeydir.”",
          },
          {
            idea: "“Pazartesi motivasyonu.” Fotoğraf boş bir mama kabı.",
            draft: "“Kendine inan. Bir de şunu doldur.”",
          },
        ],
        ideaReply: "Fikir agent'ı: {text}",
        draftReply: "Yazı agent'ı: {text}",
        scheduleReply:
          "Planlama agent'ı: Onayladın. 03:00'e ayarlandı. Kitle uyanık. O da öyle.",
        imageLabel: "Üretilmiş bir gönderi görseli",
        caption: "Oyuncak bir sohbet. Tek müşterisi bir kedi.",
      },
    },

    medi: {
      slug: "medi-ai",
      name: "Medi AI",
      location: "Google ideathon",
      summary: "Bir fikir, iki gün, sıfır uyku.",
      headlineMetric: "48 saat",
      bodyMd:
        "Gemini ve LangChain ile yapılmış bir sağlık asistanı; 48 saatlik bir Google ideathon'unda geliştirildi. Deadline'ın da bir tasarım aracı olduğunu güzelce hatırlattı.",
      facts: null,
      builtWith: {
        heading: "Neyle yapıldı",
        items: ["Gemini", "LangChain", "React + TypeScript"],
      },
      ...noSeo,
      ...pub,
      demoContent: {
        heading: "İki gün, tek slider",
        canvasLabel: "Pencerenin dışındaki gökyüzü, saate göre değişiyor",
        hourLabel: "Saat {h} / {total}",
        play: "48 saati oynat",
        note: "48 saat genelde böyle geçer; birebir döküm değil.",
        hours: 48,
        captions: [
          {
            hour: 0,
            text: "0. saat. Bir tema, bir ekip ve tertemiz bir beyaz tahta.",
          },
          { hour: 6, text: "Beyaz tahta artık temiz değil." },
          { hour: 12, text: "Fikrin ilk versiyonu. Fazla şey yapıyor." },
          { hour: 20, text: "İkinci versiyon. Tek bir şey yapıyor." },
          {
            hour: 28,
            text: "Biri “ya pivot yapsak” diyor. Kimse göz göze gelmiyor.",
          },
          {
            hour: 36,
            text: "Bir laptopta çalışıyor. Laptopu yerinden oynatma.",
          },
          { hour: 43, text: "Slaytlar. Birden her şey slayt." },
          { hour: 48, text: "48. saat. Eller klavyeden çekilsin." },
        ],
      },
    },
  },

  loot: {
    l1: {
      name: "Bitmeyen Örsün Çekici",
      value: "Aylık kreatif üretimi, kat kat büyüdü",
      how: null,
      ...pub,
    },
    l2: {
      name: "565 Rünlü Kodeks",
      value: "Her kreatifte 14 katman, 565 etiket",
      how: null,
      ...pub,
    },
    l3: {
      name: "Çağırma Borusu",
      value: "Marketing OS, herkesin Claude'una açık",
      how: null,
      ...pub,
    },
    l4: {
      name: "Çeviklik Çizmeleri",
      value: "Dashboard: 9 sn'den 0,7 sn'ye",
      how: null,
      ...pub,
    },
    l5: {
      name: "Hataya Karşı Muska",
      value: "Pipeline koşuları: aksaktan neredeyse kusursuza",
      how: null,
      ...pub,
    },
    l6: {
      name: "Hızlanmış Dil",
      value: "Yanıtlar: 12 saatten 3 saniyeye",
      how: null,
      ...pub,
    },
    l7: {
      name: "Yönetmelik Parşömeni",
      value: "Yapı yönetmeliği, sade cevaplarla",
      how: null,
      ...pub,
    },
    l8: {
      name: "Komuta Kâğıt Uçağı",
      value: "Telegram'dan yönetilen bir içerik ekibi",
      how: null,
      ...pub,
    },
    l9: {
      name: "Kum Saati, İki Gün",
      value: "48 saatlik Google ideathon",
      how: null,
      ...pub,
    },
    l10: {
      name: "Alba'nın Güveni",
      value: "Bir metrik değil. Kazanması daha zor.",
      how: null,
      ...pub,
    },
    c1: {
      name: "Yalanıp Parlatılmış Kap",
      value: "Alba yemeğini yedi. Alba aksini iddia ediyor.",
      how: "Birini besle",
      ...pub,
    },
    c2: {
      name: "İlk Kreatifin",
      value: "Senin elinden çıktı, başrolde bir kedi.",
      how: "Ad Forge'u kullan",
      ...pub,
    },
    c3: {
      name: "Altın Tüy Yumağı",
      value: "Doğal 20. Lütfen dokunma.",
      how: "20 at",
      ...pub,
    },
    c4: {
      name: "Revert Edilen PR",
      value: "Doğal 1. İki onayı vardı.",
      how: "1 at",
      ...pub,
    },
    c5: {
      name: "Root Erişimi, İptal Edildi",
      value: "Root kullanıcısı Alba.",
      how: "Terminalde kaba ol",
      ...pub,
    },
    c6: {
      name: "Root Erişim Rozeti",
      value: "Kaze'yi hack'leyemezsin. Ona mail atabilirsin.",
      how: "Listede olmayan bir komut. Epey sinematik.",
      ...pub,
    },
    c7: {
      name: "Pafta A-01",
      value: "REV: sonsuza dek.",
      how: "Listede olmayan bir komut. Dört harf.",
      ...pub,
    },
    c8: {
      name: "Âlimin Ayracı",
      value: "Her bölüm. Alba kontrol etti.",
      how: "Bir yazıyı baştan sona oku",
      ...pub,
    },
  },

  timeline: {
    nativeminds: {
      whenLabel: "Ara 2025 – bugün",
      title: "Creative Technologist & MarTech AI Engineer, NativeMinds",
      detail:
        "Bir uygulama stüdyosunda şirket içi Marketing OS: bir marka ve ürün portföyü, en bilineni kitUP (37 milyon+ kullanıcı), 20+ dilde reklam, on binlerce reklam otomatik yayında. Kreatif pipeline'lar, Creative DNA, MCP server'ları, performans agent'ları.",
      ...pub,
    },
    "obk-automation": {
      whenLabel: "2025",
      title: "AI Product Manager, OBK Automation",
      detail: "LeanBot dahil 11 AI otomasyon projesi.",
      ...pub,
    },
    tradewizz: {
      whenLabel: "2021 – 2025",
      title: "Kurucu ortak ve TPM, TradeWizz",
      detail: "Amazon satıcıları için SaaS.",
      ...pub,
    },
    earlier: {
      whenLabel: "Daha önce",
      title: "Kurucu ortak, Albatros Caravan. Proje Direktörü, ADABTE",
      detail: null,
      ...pub,
    },
    "n8n-fal-meetup": {
      whenLabel: "Eki 2026",
      title: "Konuşmacı, n8n × fal Meetup İzmir",
      detail: "134 kayıt.",
      ...pub,
    },
    "storyboard-to-video": {
      whenLabel: "May 2026",
      title: "Workshop: “Storyboard to Video”",
      detail: "İzmir'deki ilk resmi n8n workshop'unda.",
      ...pub,
    },
  },

  skills: {
    "agentic-ai": { name: "Agentic AI", ...pub },
    "llm-agents": { name: "LLM agent'ları", ...pub },
    "mcp-servers": { name: "MCP server'ları", ...pub },
    "durable-workflows": { name: "Durable workflow'lar", ...pub },
    rag: { name: "RAG", ...pub },
    n8n: { name: "n8n", ...pub },
    "fal-ai": { name: "fal.ai", ...pub },
    gemini: { name: "Gemini", ...pub },
    elevenlabs: { name: "ElevenLabs", ...pub },
    minimax: { name: "MiniMax", ...pub },
    "meta-ads-api": { name: "Meta Ads API", ...pub },
    "tiktok-ads-api": { name: "TikTok Ads API", ...pub },
    "google-ads-api": { name: "Google Ads API", ...pub },
  },

  posts: {
    // A draft like its English original (docs/v2/blog/*.tr.md): unpublished
    // until Kaze approves it.
    "i-hired-an-ai-to-design-my-portfolio": readBlogPost(
      BLOG_FILE.replace(/\.md$/, ".tr.md"),
    ).translation,
    "talking-to-basil": {
      slug: "basil-ile-konusmak",
      title: "Basil ile Konuşmak: Özelleştirilmiş Bir GPT Agent'ı",
      subtitle: null,
      category: "AI Agent'ları",
      tags: ["#AI", "#AGENTS"],
      bodyMd: null,
      readingMinutes: null,
      ...noSeo,
      ...pub,
    },
    "hydro-lab-v2": {
      slug: "hydro-lab-v2",
      title: "Hydro Lab v2.0: Yüksek Basınçlı Aeroponiğe Geçiş",
      subtitle: null,
      category: "Ev Laboratuvarı",
      tags: ["#HARDWARE", "#BUILD"],
      bodyMd: null,
      readingMinutes: null,
      ...noSeo,
      ...pub,
    },
    "desktop-environment-in-html": {
      slug: "html-ile-masaustu-ortami",
      title: "HTML/Tailwind ile Bir ‘Masaüstü Ortamı’ Yapmak",
      subtitle: null,
      category: "Kreatif Teknoloji",
      tags: ["#DESIGN", "#BUILD"],
      bodyMd: null,
      readingMinutes: null,
      ...noSeo,
      ...pub,
    },
  },

  blocks: {
    "os.chrome": {
      logo: "KazeOS",
      navLabel: "Ana menü",
      nav: {
        quests: "Görevler",
        about: "Hakkımda",
        cv: "CV",
        contact: "İletişim",
      },
      floorsLabel: "Katlar",
      floors: {
        roof: { lift: "Çatı", section: "Çatı" },
        desk: { lift: "Masa", section: "Masa" },
        dungeon: { lift: "Zindan", section: "Görevler zindanı" },
        lab: { lift: "Lab", section: "Research Lab" },
      },
      clock: {
        label: "Saat. Hobbit saatine geç",
        meals: [
          { before: 6, name: "uyku, tabii ki" },
          { before: 9, name: "kahvaltı" },
          { before: 11, name: "ikinci kahvaltı" },
          { before: 12, name: "kuşluk" },
          { before: 15, name: "öğle yemeği" },
          { before: 17, name: "ikindi çayı" },
          { before: 20, name: "akşam yemeği" },
          { before: 22, name: "gece yemeği" },
          { before: 24, name: "son bir atıştırmalık" },
        ],
      },
      tabHidden: "Alba diğer sekmelerini yargılıyor",
      window: {
        tabsLabel: "Açık pencereler",
        close: "Pencereyi kapat",
        closeTab: "Kapat: {title}",
      },
      strip: {
        label: "Araçlar",
        feed: { full: "Alba'yı besle", short: "Besle" },
        roll: { full: "D20 at", short: "Zar" },
        forge: { full: "Ad Forge", short: "Forge" },
        terminal: { full: "Terminal", short: "Terminal" },
        loot: { full: "Loot", short: "Loot" },
      },
      toys: {
        label: "Alba'nın oyuncağı",
        laser: "Lazer",
        yarn: "Yün",
        nap: "Şekerleme",
      },
    },
    "roof.sign": {
      heading: "Ay bir D20.",
      lead: "Hadi, at onu. Hep doğru bir şeyin üstüne düşer; bire düştüğü zamanlar hariç.",
      throw: "Ayı at",
      project: "Üstüne reklam yansıt",
    },
    "status.lines": {
      initial: "Harflere tıklanabiliyor. Aya da.",
      adOnMoon: "Reklamın ayda.",
    },
    "world.levels": {
      names: [
        "Dünya uykuda",
        "Bir şeyler kıpırdıyor",
        "Masa doluyor",
        "Tepelerde ışıklar",
        "Bir kapı var",
        "Uyanık",
      ],
      tips: [
        "Harflere tıklayabilirsin. Aya da.",
        "Bir çatı var. Bir de bodrum.",
        "O tepelerde biri yaşıyor.",
        "Mühürlü kapı bodrumda.",
        "Tamamen uyanık. Bütün meşaleler yanıyor.",
      ],
      openAll: "Bütün dünyayı uyandır",
      calm: "Dünya uykuda kalsın",
      wake: "Uyansın artık",
    },
    "quests.shell": { back: "← Bütün görevler" },
    notFound: {
      title: "404",
      heading: "404. Geçemezsin.",
      lead: "Köprü yıkık, sayfa yok ve tam yürümek istediğin yerde bir kedi oturuyor.",
      back: "Görev listesine dön",
      turn: "Geri dön",
    },
    albaFile: {
      title: "alba.personnel",
      heading: "Alba",
      meta: "Sınıf: Haydut. Hizalanma: kaotik, sonra uykuda.",
      review: {
        heading: "Değerlendirme dönemi: hepsi",
        items: [
          {
            term: "Güçlü yanları",
            detail:
              "Lazerler. Yün. Hangi pencereyi okuyorsan onun üstüne oturmak.",
          },
          {
            term: "Gelişime açık",
            detail: "Pencerelerin genişliğini tahmin etmek.",
          },
          { term: "Maaş", detail: "İkinci kahvaltı." },
        ],
      },
    },
    "alba.lines": {
      events: {
        wake: "Tek göz. Şimdilik bu kadarı.",
        pounce: "Fizik elinden geleni yapıyor.",
        catch: "Yakaladı. Ne yapacağına dair hiçbir planı yok.",
        bonk: "Pencere hep oradaydı.",
        topple: "Taşıyıcı harfti. Muhtemelen sorun yok.",
        pet: "Onaylandı.",
        angry: "Bu kadarı fazla. Uyarılmıştın.",
      },
      puffs: {
        sleep: "z",
        purr: ["mırrr", "mrrp"],
        hiss: "hıss",
        nom: "nom",
        bonk: "bonk",
        kibble: "•",
      },
      feeding: {
        bowlLabel: "Alba'nın kabını doldur",
        heard: "Alba duydu.",
        quote: "Alba: “{line}”",
        lines: [
          "Kabul edilebilir.",
          "Beş dakika sonra yine buradayım.",
          "Bu kahvaltıydı. Devamı bekleniyor.",
          "Yazılarını okumaya devam edebilirsin.",
          "Dört yıldız. Porsiyonlar küçük.",
        ],
      },
      coat: { black: "bu da kim?", no: "Hayır.", correct: "Doğru." },
      scholar: "Okuyabiliyorsun!",
      classic: { doubleClick: "Mrrow?", angry: "HISSSS!" },
    },
    "dice.notes": {
      notes: [
        {
          upTo: 1,
          text: "Kritik başarısızlık. Alba klavyenin üstüne oturdu. Workflow yine de son checkpoint'inden devam etti.",
        },
        {
          upTo: 4,
          text: "218 alarm, gece çalışan bir triage agent'ına girdi. 16 iş olarak çıktı.",
        },
        {
          upTo: 7,
          text: "Production'da 25'ten fazla n8n workflow'u çalışıyor; toplamda 450'yi aşkın node.",
        },
        {
          upTo: 10,
          text: "“Storyboard to Video”, İzmir'in ilk resmi n8n workshop'unda, Mayıs 2026'da anlatıldı.",
        },
        {
          upTo: 13,
          text: "Creative DNA koca bir videoyu hook'tan kapanış kartına kadar okuyup 14 katmanda etiketliyor.",
        },
        {
          upTo: 16,
          text: "Tasarımcılar ve UA yöneticileri sohbetten çıkmadan reklam üretiyor, yüklüyor, analiz ediyor ve yayınlıyor.",
        },
        {
          upTo: 19,
          text: "İzmir'deki n8n × fal Meetup'a 134 kişi kayıt oldu. Sahnede Kaze vardı.",
        },
        {
          upTo: 20,
          text: "Doğal 20. Artık kediyi sevebilirsin. (Zaten hep sevebiliyordun.)",
        },
      ],
      ohNo: "Eyvah.",
      moonLabel: "Ayı at. Yirmi yüzlü bir zar.",
      popup: { pending: "…", inAir: "Zar havada." },
      bonus: {
        roll: "Bonus not için zar at",
        again: "Bir daha at",
        rolling: "Atılıyor…",
        caption: "Yirmiler kutlanır. Birler unutulmaz.",
        result: "{n}. {note}",
      },
    },
    "dice.crits": {
      eclipse: {
        title: "Kritik başarı",
        subtitle: "Doğal 20. Normalde bundan küçüktür.",
      },
      panic: {
        label: "Sahte çökme. Geri dönmek için bir tuşa bas.",
        headlines: [
          "1 attın. PR'ın revert edildi.",
          "1 attın. Alba cuma günü deploy etti.",
          "1 attın. Mama kabı null'dı.",
          "1 attın. Alba zarı masadan itti, sonra da main'e push'ladı.",
        ],
        body: [
          "*** KazeOS KERNEL PANIC ***  critical_failure: 0x01",
          "process   1 (alba)  state: kendini beğenmiş",
          "whiskers  0xCAFEBABE   tail 0x000PUFF   paws 4/4 klavyede",
          "stack     masa → kenar → yer → kimse bir şey görmedi",
        ],
        collecting: "Tüy yumakları toplanıyor… %{n}",
        collected: "Tüy yumakları toplanıyor… bitti. 37 tane bulundu.",
        footer: "Hiçbir şey kaybolmadı. Açtığın her şey hâlâ açık.",
        reboot: "Yeniden başlat",
      },
      reboot: {
        lines: ["Alba güç düğmesine", "basılı tutuyor."],
        barName: "Yeniden başlatılıyor",
      },
    },
    "boot.lines": { barName: "KazeOS yükleniyor", label: "Kedi uyandırılıyor" },
    "mordor.quips": {
      quips: [
        { at: 0, text: "Shire'dan çıkılıyor. Hiçbir şey unutulmadı, galiba." },
        { at: 0.16, text: "Kısa bir mola. Build cache sıcak." },
        { at: 0.36, text: "Madenlerden uzak duruluyor. Madenlere giriliyor." },
        { at: 0.56, text: "Prod'a öylece çıkılmaz." },
        { at: 0.82, text: "%99. Bir süredir %99." },
        { at: 1, text: "Teslim edildi. Yüzük ateşte, build yeşil." },
      ],
      defaultName: "İlerleme",
      road: {
        title: "progress.bar",
        heading: "Mordor'a yürüyüş",
        barName: "Mordor'a yürüyüş",
        captions: [
          { below: 0.16, text: "Shire'dan çıkılıyor" },
          { below: 0.36, text: "Mantarlara kestirme yol" },
          {
            below: 0.58,
            text: "Madenlerden uzak duruluyor. Madenlere giriliyor.",
          },
          { below: 0.82, text: "Kartallardan kimse bahsetmiyor" },
          { below: 1, text: "%99. Yükleme öylece bitmez." },
        ],
        arrived:
          "Teslim edildi. Buradaki her şey gibi çökmeye dayanıklı ve kaldığı yerden devam ediyor.",
        start: "Yürümeye başla",
        keep: "Yürümeye devam",
        again: "Yeniden yürü",
        eagles: "Kartallara bin",
        eaglesCaption: "Ah. Bu baştan beri bir seçenekmiş.",
      },
    },
    "loot.copy": {
      title: "Loot",
      lead: "{total} parçadan {found} tanesi bulundu. İlk rafta gerçek işlerden gerçek sonuçlar var. İkinci rafta yok.",
      results: "Sonuçlar",
      curios: "Tuhaflıklar",
      found: "{tier}. {value}",
      unfoundResult: "Sonucu almak için aç",
      unfoundDoor: "Mühürlü bir klasör",
      unfoundCurio: "Tuhaflık, henüz bulunmadı",
      toast: "{tier} loot. {value}",
      tiers: {
        common: "Sıradan",
        uncommon: "Az bulunur",
        rare: "Nadir",
        epic: "Destansı",
        legendary: "Efsanevi",
        mythic: "Mitik",
        crafted: "El yapımı",
        cursed: "Lanetli",
        forbidden: "Yasak",
        priceless: "Paha biçilmez",
        learned: "Okumuş",
      },
    },
    "view.about": {
      title: "Hakkımda",
      heading: "Aklı Üründe, Eli Kodda.",
      lead: "Kadir Zeyrek, kısaca Kaze. kitUP'la bilinen uygulama stüdyosu NativeMinds'ta Creative Technologist & MarTech AI Engineer'ım; kreatif fabrikasını kuruyorum.",
      quote:
        "Agent'lara reklam yazmayı, dashboard okumayı ve kampanya başlatmayı öğrettim. Bu Hakkımda yazısını ise kendim yazdım. Çoğunu.",
      classes: {
        heading: "Tek karakter, üç sınıf",
        items: [
          {
            term: "Creative Technologist",
            detail:
              "Kanıtın tam içindesin. Alba kare kare çizilmedi, kodla, kemik kemik canlandırıldı; Ad Forge da tarayıcında gerçek bir reklam kuruyor.",
          },
          {
            term: "MarTech AI Engineer",
            detail:
              "Reklam kreatifinden kampanya lansmanına: Meta ve TikTok lansman otomasyonu, Creative DNA, performans agent'ları.",
          },
          {
            term: "AI Engineer",
            detail:
              "Agent'lar, MCP server'ları, durable workflow'lar, RAG. Şimdiye kadar yaptıklarım: çoklu agent'lı bir destek botu (LeanBot), yapı yönetmelikleri için bir RAG asistanı (Mimario), beş MCP server ve pazarlama, tasarım, İK için n8n otomasyonları.",
          },
        ],
      },
      inventoryHeading: "Envanter",
      contact: "İletişime geç",
      timeline: "Zaman arşivi",
    },
    "view.archives": { title: "Zaman arşivi", heading: "Zaman arşivi" },
    "view.cv": {
      title: "Özgeçmiş",
      download: "PDF indir",
      print: "Bu sayfayı yazdır",
      contact: "İletişim",
      experience: "Deneyim",
      results: {
        heading: "Öne çıkan sonuçlar",
        items: [
          {
            term: "13",
            detail: "Marketing OS için yazdığım durable AI pipeline'ları",
          },
          {
            term: "14 / 565",
            detail: "Creative DNA katmanı ve etiketi, her kreatifte",
          },
          { term: "5", detail: "Tasarımcılar için kurduğum MCP server'ları" },
          { term: "~%68", detail: "AI agent'larıyla birlikte yazılan commit" },
          { term: "9 sn → 0,7 sn", detail: "Dashboard açılış süresi" },
          { term: "25+", detail: "Production'da n8n workflow'u, 450+ node" },
        ],
      },
      projects: {
        heading: "Projeler",
        items: [
          { term: "Mimario", detail: "Yapı yönetmelikleri için RAG asistanı" },
          {
            term: "Social Media Agent",
            detail: "Telegram'dan yönetilen çoklu agent'lı içerik sistemi",
          },
          {
            term: "Medi AI",
            detail: "Gemini ile sağlık asistanı, 48 saatlik Google ideathon",
          },
        ],
      },
    },
    "view.contact": {
      title: "İletişim",
      heading: "İnsana bir merhaba de.",
      lead: "Kedi müsait değil. Programı dolu. Ankara'dan uzaktan çalışıyorum (UTC+3).",
      readCv: "Bunun yerine CV'yi burada oku",
    },
    friendDoor: {
      room: {
        name: "Mühürlü Kapı",
        summary: "Bir dost istiyor.",
        metric: "Anahtar gerekmez",
      },
      title: "Mühürlü bir klasör",
      heading: "Dost de ve gir.",
      lead: "Yazıt bir bilmece. Yavaşça okursan aynı zamanda cevabın kendisi.",
      passwordLabel: "Parola",
      error:
        "Taş kıpırdamıyor. “Dost” kelimesinin Elfçesini dene. m ile başlıyor.",
      speak: "Söyle",
      push: "Kapıyı itiver",
      passwords: ["mellon", "friend", "dost"],
      inside: {
        heading: "Hoş geldin, dost.",
        lead: "Kapının ardında: hazine yok, üç dosya ve biraz kedi tüyü var.",
        files: [
          {
            target: "road",
            name: "progress.bar",
            note: "Yükleme öylece bitmez.",
          },
          {
            target: "404",
            name: "burada olmayan bir sayfa",
            note: "Bir dakika önce buradaydı.",
          },
          {
            target: "alba",
            name: "alba.personnel",
            note: "Gizli. Her gece okuyor.",
          },
        ],
      },
    },
    "adforge.copy": {
      title: "Ad Forge",
      lead: "Üç şey seç. Minik bir pipeline reklamı gözünün önünde çizer, kontrol eder ve etiketler. Hiçbir AI çağrılmıyor: hepsi kod ve bir kedi.",
      legends: { product: "Ürün", hook: "Hook", format: "Format" },
      products: {
        laser: {
          name: "Kırmızı Nokta",
          cta: "Şimdi atla",
          copy: {
            question: "Gece 3'te canın mı sıkıldı?",
            secret: "Onu asla yakalayamayacaksın.",
            proof: "Çok ciddi bir kedide test edildi.",
            offer: "Bir nokta al. Sonsuza dek kovala.",
          },
        },
        yarn: {
          name: "Bitmeyen Yün",
          cta: "Çöz onu",
          copy: {
            question: "Salonu kim çözdü?",
            secret: "Mesele hep koltuktu.",
            proof: "Dokuz can. Tek yumak.",
            offer: "Tek yumak. Bütün mobilyaların.",
          },
        },
        bowl: {
          name: "İkinci Kahvaltı",
          cta: "Doldur",
          copy: {
            question: "Kahvaltını çoktan ettin mi?",
            secret: "Kap hiç dolu değildi.",
            proof: "Alba onayladı. İki kez.",
            offer: "İki kahvaltı. Tek kap.",
          },
        },
        box: {
          name: "Kutu",
          cta: "İçine gir",
          copy: {
            question: "Oyuncağa ne gerek var?",
            secret: "Sığıyorsa oturur.",
            proof: "On üzerinden on. İçine oturuldu.",
            offer: "Her kutuyla bedava oyuncak.",
          },
        },
      },
      hooks: {
        question: "Soru",
        secret: "Sır",
        proof: "Kanıt",
        offer: "Teklif",
      },
      palettes: [
        "Ay Işığı",
        "Gece Yarısı",
        "Alarm",
        "Fener",
        "Yün",
        "Kedi Otu",
      ],
      layouts: { loud: "Önce başlık", still: "Önce ürün", star: "Önce oyuncu" },
      backdrops: {
        rays: "Işınlar",
        checks: "Kareler",
        moon: "Ay",
        stripes: "Çizgiler",
        dots: "Benekler",
      },
      poses: {
        sit: "Oturuyor",
        stand: "Geziniyor",
        loaf: "Somun gibi",
        stalk: "Pusuda",
        angry: "Alınmış",
        air: "Havada",
      },
      tags: {
        hook: "Hook",
        words: "Kelime",
        layout: "Yerleşim",
        product: "Ürün",
        talent: "Oyuncu",
        pose: "Poz",
        palette: "Palet",
        backdrop: "Zemin",
        contrast: "Kontrast",
        button: "Buton",
      },
      wordsValue: "Başlıkta {n} kelime",
      talentValue: "Kedi",
      contrastValue: "{ratio} : 1",
      forge: "Kalıba dök",
      again: "Bir tane daha dök",
      benchEmpty: "Tezgâh boş.",
      canvasEmpty: "Reklamın burada belirecek",
      canvasDone: "{product} için üretilmiş reklam. Başlık: {headline}",
      steps: {
        backdrop: "zemin: {backdrop}, palet “{palette}”",
        product: "ürün: {product}",
        talent: "oyuncu: bir kedi, {pose}",
        copy: "metin: yazılıyor…",
        button: "buton, marka satırı",
        check: "kontrol: kontrast {ratio}:1 {contrast}, güvenli alan {safe}",
        pass: "geçti",
        fail: "kaldı",
      },
      dna: {
        heading: "Creative DNA",
        lead: "Bitmiş yerleşimden okundu. Neyden bahsettiğini görmek için bir etikete dokun.",
      },
      homes: "Aynı reklam, başka evler",
      moon: "Aya koy",
      take: "Bir çekim daha",
      save: "PNG indir",
      barName: "Ad Forge pipeline'ı",
    },
    "terminal.help": {
      title: "Terminal",
      welcome:
        "KazeOS 2.0, kernel: cat.\nKomutlar için {slash} yaz ya da {neofetch} ile başla.",
      logLabel: "Terminal çıktısı",
      chipsLabel: "Önerilen komutlar",
      paletteLabel: "Komutlar",
      paletteButton: "Bütün komutları göster",
      categories: {
        core: "temel",
        art: "sanat",
        play: "oyun",
        secrets: "sırlar",
      },
      commands: {
        help: { description: "Bütün komutları göster. Neredeyse." },
        whoami: { description: "Sen kimsin, ben kimim" },
        about: { description: "Kaze'nin kısa versiyonu" },
        ls: { description: "Bir şeyleri listele. Dikkatli yaz." },
        quests: { description: "Projeler, sayılarıyla" },
        lab: { description: "Yazıların yaşadığı Research Lab" },
        open: { description: "Bir görevi aç", arg: "<görev>" },
        cv: { description: "CV'yi buraya yazdır" },
        contact: { description: "E-posta, LinkedIn, GitHub" },
        loot: { description: "Şimdiye kadar bulduğun her şey" },
        date: { description: "Tarih, artı en yakın öğün" },
        echo: {
          description: "Geri söyle. Pipe'larla iyi anlaşır.",
          arg: "<metin>",
        },
        clear: { description: "Ekranı temizle" },
        exit: { description: "Terminali kapat" },
        neofetch: { description: "Sistem bilgisi, kediyle birlikte" },
        albasay: { description: "Senin yerine Alba söylesin", arg: "[metin]" },
        figlet: { description: "Büyük harfler", arg: "<metin>" },
        lolcat: { description: "Gökkuşağı. İçine bir şeyler pipe'la." },
        fortune: { description: "Tek cümlelik şüpheli bilgelik" },
        donut: { description: "Bir donut, 3B, yazıyla" },
        matrix: { description: "Dijital yağmur. cmatrix de olur." },
        fire: { description: "İmlecini ısıt" },
        pipes: { description: "Ekran koruyucu olarak tesisat" },
        aquarium: { description: "Balıklar. Ve bir seyirci." },
        nyan: { description: "Alba, bir kutu ve bir gökkuşağı" },
        walk: { description: "Mordor'a, progress bar ile", arg: "[yüzde]" },
        sl: { description: "ls demek istedin" },
        "feed alba": { description: "Kabı doldur" },
        "pet alba": { description: "Nazikçe" },
        "roll d20": { description: "Zarı at" },
        forge: { description: "Bir reklam yap" },
        laser: { description: "Oyuncak: lazer" },
        yarn: { description: "Oyuncak: yün" },
        nap: { description: "Sessiz saatler" },
        wake: { description: "Bütün dünyayı uyandır" },
        calm: { description: "Yeniden uyut" },
        sudo: { description: "Daha fazla yetki iste" },
        "rm -rf /": { description: "Lütfen yapma" },
        vim: { description: "Gir. Asla çıkma." },
        love: { description: "Pafta A-01" },
        hackkaze: { description: "Root erişimi, bir nevi" },
        "speak friend": { description: "Mühürlü klasör" },
      },
      notListed: "{n} tane daha, listede yok",
      empty: "Listede bu isimde bir şey yok. Enter yine de çalıştırır.",
      footer:
        "Menü için / yaz. Tab tamamlar, oklar hatırlar, pipe'lar çalışır: “fortune | albasay | lolcat”.",
      missingOne: "{n} komut bu listede bilerek yok.",
      missingMany: "{n} komut bu listede bilerek yok.",
      allFound: "Bütün sırları buldun.",
    },
    "terminal.chips": {
      chips: [
        "neofetch",
        "donut",
        "figlet hi | lolcat",
        "sl",
        "matrix",
        "walk",
        "aquarium",
        "fire",
        "nyan",
        "albasay",
        "pipes",
        "fortune",
        "feed alba",
        "roll d20",
        "help",
      ],
    },
    "terminal.outputs": {
      whoami: [
        "Sen: zevkli bir misafir.",
        "Ben: Kadir Zeyrek (Kaze). Creative Technologist & MarTech AI Engineer.",
        "Aklı Üründe, Eli Kodda.",
      ],
      about:
        "Agent'lara reklam yazmayı, dashboard okumayı ve kampanya başlatmayı öğrettim. Bunu ise kendim yazdım. Çoğunu.",
      more: "Devamı",
      ls: {
        quests: "quests/",
        about: "about",
        cv: "cv",
        contact: "contact",
        adforge: "adforge*",
        loot: "loot/",
        sealed: "sealed/",
        alba: "alba (kullanımda)",
      },
      lab: { draftSample: "taslak, örnek", goDown: "Lab'a in" },
      loot: {
        count: "{total} parçadan {found} tanesi bulundu.",
        open: "Çantayı aç",
      },
      date: "{date}. İki kahvaltı arası bir yer.",
      opening: "{target} açılıyor…",
      noPass: "{cmd}: {target}: geçemezsin. “quests” dene.",
      nothing: "hiçbir şey",
      feed: {
        ok: "Mamalar yolda. Yukarı bak.",
        busy: "Zaten yiyor. Bir saniye ver.",
      },
      pet: "mırrr",
      toy: "Oyuncak: {toy}. Alba ilgileniyor.",
      nap: "Sessiz saatler.",
      wake: "Bütün dünya açık. Görmek için bu pencereyi kapat.",
      calm: "Şşş.",
      vim: "İkimiz de biliyoruz, asla çıkamazdın. Alıştırma için :q yaz.",
      quit: "Çalışan bir şey yok. Güvendesin.",
      sudo: [
        "Root kullanıcısı Alba.",
        "İsteğini inceledi ve şu an üstüne oturuyor.",
      ],
      rm: {
        removed: "silindi: {path}",
        paths: [
          "/usr/share/patience",
          "/etc/plans/2027",
          "/home/kaze/unfinished-side-projects",
          "/var/log/who-did-this",
        ],
        cannot: "rm: ‘/alba’ silinemiyor: aygıt ya da kaynak uykuda",
        rollback: "Geri alınıyor. Durable workflow'lar, hatırladın mı?",
      },
      speak: { moves: "Taş kıpırdıyor.", what: "Tam olarak ne söyleyeyim?" },
      alba: "mrrp?",
      notFound: "{cmd}: komut bulunamadı. Alba yemiş olabilir. {help} dene.",
      train: "ls mi? Hayır. Tren.",
      roll: {
        loaded: "Hileli zar. Not edildi.",
        result: "d20 → {n}. {note}",
        crit: "d20 → {n}. Kritik başarı!",
        fail: "d20 → {n}. Kritik başarısızlık.",
      },
      pipe: {
        notText:
          "Bu pipe uymuyor: {cmd} bir metin komutu değil. “fortune | albasay | lolcat” dene.",
        dry: "{cmd}: komut bulunamadı, o yüzden pipe kuru.",
        lolcatEmpty:
          "lolcat okuyacak bir şey istiyor. “figlet hi | lolcat” dene.",
      },
      figlet: {
        empty: "figlet bir kelime istiyor. İyisinden birini kullanıyorum.",
        tooLong: "Alba 24 harften sonra okumayı bıraktı.",
        unsupported: "O harfler kutuda yok. Düz harfler dene.",
      },
      walk: { scenic: "Bir de {link} var.", link: "manzaralı yol" },
      labSent: "Research Lab'dan gönderildi. {link}",
      backToPost: "Yazıya dön",
      cat: "Kedi istedin.",
      hackAlias: "hack → hackkaze",
    },
    "terminal.cv": {
      heading: "KADIR ZEYREK (KAZE)",
      rows: [
        {
          label: "Ara 2025 – bugün",
          text: "Creative Technologist & MarTech AI Engineer, NativeMinds",
        },
        { label: "2025", text: "AI Product Manager, OBK Automation" },
        { label: "2021 – 2025", text: "Kurucu ortak ve TPM, TradeWizz" },
        {
          label: "Daha önce",
          text: "Kurucu ortak, Albatros Caravan. Proje Direktörü, ADABTE",
        },
        {
          label: "Sahne",
          text: "n8n × fal Meetup İzmir, Eki 2026. n8n workshop İzmir, May 2026",
        },
      ],
      openFull: "CV'nin tamamını aç",
      pdf: "cv.pdf",
    },
    "terminal.neofetch": {
      title: "kaze@kazeos",
      fields: [
        { label: "OS", value: "KazeOS 2.0" },
        { label: "Kernel", value: "cat" },
        { label: "Host", value: "Ankara" },
        { label: "Shell", value: "Creative Technologist" },
        { label: "DE", value: "MarTech AI Engineer" },
        { label: "Uptime", value: "yıllardır" },
        {
          label: "Packages",
          value: "n8n, MCP, Claude, fal.ai, Gemini, ElevenLabs",
        },
        { label: "WM", value: "Alba (pencereleri elle taşır)" },
        { label: "Display", value: "{w}x{h}, biraz parlak" },
        { label: "CPU", value: "Aklı üründe" },
        { label: "GPU", value: "Eli kodda" },
        { label: "Memory", value: "14 katman, 565 etiket" },
        { label: "Cat", value: "Alba" },
      ],
    },
    "terminal.fortunes": {
      lines: [
        "Her dolaşan kaybolmuş değildir. Bazıları bir webhook bekliyor.",
        "Cuma günü öylece prod'a çıkılmaz.",
        "Geçemezsin. Testsiz hiç geçemezsin.",
        "İkinci kahvaltı, backoff'lu bir retry'dan ibarettir.",
        "Yol uzar gider. Backlog da öyle.",
        "En küçük model bile pipeline'ın gidişatını değiştirebilir.",
        "Bir büyücü asla geç kalmaz. Kuyruğu kalıcıdır.",
        "Gizli tut, güvende tut, repodan uzak tut.",
        "Bir sandık buldun. Şeması olmayan bir JSON dosyası. İnisiyatif için zar at.",
        "Zindan efendisi evet diyor. Product ise gelecek çeyrek diyor.",
        "Grubu asla bölme. Workflow'u böl.",
        "Ejderha baştan beri eksik bir noktalı virgülmüş.",
        "Elbette deneyebilirsin. (20'de 1 ihtimal.)",
        "Karizma, stakeholder toplantısına kadar feda edilecek bir stat'tır.",
        "Haydut agent, tool erişimi olan bir hayduttan ibarettir.",
        "Model kendinden emin. Bu, haklı olmakla aynı şey değil.",
        "Attention is all you need. Alba bunu yıllardır biliyor.",
        "Her demo bir kez çalışır. Avantajla zar at.",
        "Çıktı seni şaşırtıyorsa logla. Seni mutlu ediyorsa seed'i sabitle.",
        "Bir sonraki token'ın hoş bir şey olacak.",
        "Pull request getiren kedilerden sakın.",
        "Bazı komutlar hiçbir listede yok. Love onlardan biri.",
      ],
    },
    "terminal.catLines": {
      lines: [
        "Prompt'un iyi. Context window'un balık dolu.",
        "PR'ı inceledim. Üstüne oturdum.",
        "Fareyi ben de gördüysem halüsinasyon sayılmaz.",
        "Kaze kahvaltı hariç her şeyi otomatikleştirdi. Ticket açtım.",
        "Çıkış koşulu olmayan bir agent, lazerli halimden farksız.",
        "Dokuz canım var, sıfır rollback planım.",
        "Temperature 0 demek kalorifer kapalı demek. Düzelt şunu.",
        "İnsanı kapatıp açmayı denedin mi?",
        "RAG: Rastgele Akvaryum Getir.",
        "Döngüde insan. Klavyede kedi.",
      ],
    },
    "terminal.shows": {
      byes: {
        donut: "Taşıyıcıydı.",
        fire: "Her şey yolunda. Alba sıcaklığın tadını çıkardı.",
        pipes: "Sızıntı yok. Her şeyin bir ilki var.",
        matrix: "Kaşık yok. Mama kabı da yok.",
        aquarium: "Kimse yenmedi. Alba bunun kayda geçmesini istiyor.",
        sl: "ls demek istedin. Tren umursamadı.",
      },
      nyan: {
        caption: "Alba {s} saniyedir nyan'lıyor",
        bye: "{s} saniye nyan'ladı. Kişisel rekor.",
      },
      matrixWords: [
        "ALBA",
        "KAZE",
        "MIYAV",
        "MAMA",
        "N8N",
        "MCP",
        "MIRR",
        "BEYAZPATIYITAKIPET",
      ],
      trainCars: [
        { top: "n8n", bottom: "25+ workflow" },
        { top: "MCP", bottom: "5 server" },
        { top: "FORGE", bottom: "13 pipeline" },
        { top: "MAMA", bottom: "kırılacak eşya" },
      ],
      stop: {
        desktop: "durdurmak için bir tuş, q ya da Ctrl+C",
        mobile: "durdurmak için dokun",
      },
      label: "{name}, hareketli bir ASCII çizimi. Durdurmak için bir tuşa bas.",
    },
    "terminal.hackkaze": {
      simulation: "SİMÜLASYON. Aşağıdaki her host, port ve parola uydurma.",
      abortHint: {
        desktop: "iptal için bir tuşa bas",
        mobile: "iptal için dokun",
      },
      init: "Exploit başlatılıyor…",
      target: "hedef: kaze@kazeos",
      targetNote: "(hayali, çoğu hedef gibi)",
      scanning: "portlar taranıyor",
      ports: [
        { port: "22/tcp", state: "open", note: "ssh, kedi korumasında" },
        { port: "80/tcp", state: "open", note: "şu an içinde duruyorsun" },
        { port: "1337/tcp", state: "filtered", note: "ödül maması kavanozu" },
        { port: "5678/tcp", state: "open", note: "25+ workflow, hepsi uyanık" },
        { port: "9999/tcp", state: "closed", note: "kum kabı. sakın tarama." },
      ],
      firewall: "firewall aşılıyor",
      purrwall: "mırr-wall aşılıyor",
      dumpWords: [
        "..miyav.",
        "..mama..",
        "mirr.exe",
        "..n8n...",
        ".kutu...",
        "=^.^=...",
      ],
      mainframe: "mainframe'e yürünüyor",
      stealth: "gizlenme zarı: d20 → ",
      signalLost: "sinyal kayboldu",
      noCarrier: "NO CARRIER",
      cracking: "parola kırılıyor (sahte)",
      found: "parola bulundu: {pw}",
      foundNote: "(sahte. hiçbir şey açmıyor)",
      passwords: [
        "alba_root_42",
        "ikinci_kahvalti",
        "mama_saat_0500",
        "hunter2_ama_kedi",
        "gecemezsin_pw",
      ],
      granted: "erisim verildi",
      paw: "asdfghjkl;;;;;;;;;;;;;;;;;;;;",
      success: {
        result: "d20 → {n}. ERİŞİM VERİLDİ",
        kidding:
          "…şaka şaka. Kaze'yi hack'leyemezsin. Ama ona bir merhaba diyebilirsin.",
        albasay: "O benim klavyemdi.",
        contact: "İletişimi aç",
        cv: "CV'yi aç",
      },
      failure: {
        result: "d20 → 1. Bağlantı koptu.",
        error: "HATA: Alba modemin fişini çekti.",
        reason: "Isıtmalı battaniyesi için prize ihtiyacı vardı.",
        retry: "Tekrar dene",
      },
      aborted: "İz temizlendi. Kimse görmedi. Bir de ön kapı var: {link}.",
      abortedLink: "iletişim",
    },
    love: {
      code: [
        [
          { kind: "keyword", text: "const" },
          { kind: "plain", text: " zehra " },
          { kind: "operator", text: "=" },
          { kind: "keyword", text: " new " },
          { kind: "type", text: "Architect" },
          { kind: "operator", text: "(" },
          { kind: "string", text: '"Zehra"' },
          { kind: "operator", text: ");" },
        ],
        [
          { kind: "plain", text: "kaze." },
          { kind: "function", text: "marry" },
          { kind: "operator", text: "(" },
          { kind: "plain", text: "zehra" },
          { kind: "operator", text: ", " },
          { kind: "string", text: '"2026-11-07"' },
          { kind: "operator", text: ");" },
        ],
        [
          {
            kind: "comment",
            text: "// ✓ build başarılı · 0 uyarı · rollback planı yok",
          },
        ],
      ],
      married: "2026-11-07",
      titleBlock: {
        project: { label: "PROJE", value: "Ev" },
        scale: { label: "ÖLÇEK", value: "1:1" },
        architect: { label: "MİMAR", value: "Zehra" },
        engineer: { label: "MÜHENDİS", value: "Kaze" },
        date: { label: "TARİH", value: "2026-11-07" },
        rev: { label: "REV", value: "sonsuza dek" },
      },
      notes: { material: "MALZEME: koşulsuz", scale: "ÖLÇEK 1:1" },
      uptime: {
        one: "uptime: {n} gündür birlikte",
        other: "uptime: {n} gündür birlikte",
      },
      label:
        "Bir kalbin mimari çizimi. Genişlik sonsuz, yükseklik sonsuz. Malzeme: koşulsuz. Ölçek 1'e 1. Proje: Ev. Mimar: Zehra. Mühendis: Kaze. Tarih: 2026-11-07. Revizyon: sonsuza dek. {uptime}.",
      footer: {
        desktop: "çizimi kapatmak için bir tuşa bas",
        mobile: "çizimi kapatmak için dokun",
      },
      saved: "// çizim kaydedildi. rev: sonsuza dek",
    },
    "lab.copy": {
      heading: "Research Lab",
      lead: "Biten işlerin bir sırtı olur. Taslaklar hâlâ iple bağlı.",
      everything: "Hepsi",
      byCategory: "Kategoriye göre süz",
      byTag: "Etikete göre süz",
      found: {
        all: "Tezgâhta {n} tane var, biri bitmiş.",
        some: "Tezgâhta {total} taneden {n} tanesi.",
      },
      empty: "Tezgâh boş. Alba yapmadı.",
      reset: "Hepsini geri koy",
      draftSample: "Taslak, örnek kayıt",
      draft: "Taslak",
      readTime: "{n} dk okuma",
      readTimeShort: "{n} dk",
      contents: "İçindekiler",
      road: {
        name: "Okuma ilerlemesi",
        left: "Mordor'a {n} dk kaldı",
        nearly: "Az kaldı",
        eagle: "Kartalla geldin. Sayılmaz.",
        done: "Mordor'a vardın",
      },
      scholar: {
        title: "Âlim",
        done: "Her bölümü okudun. Ayraç çantanda.",
        progress: "{total} bölümden {n} tanesi",
        skipped: "Alba atladığını gördü.",
        goBack: "“{chapter}” bölümüne dön",
      },
      share: {
        copy: "Bağlantıyı kopyala",
        copied: "Bağlantı kopyalandı.",
        back: "Yığına dön",
      },
      around: {
        label: "Diğer yazılar",
        previous: "Yığında önceki",
        next: "Yığında sonraki",
        draftSuffix: ", taslak",
      },
      sample: {
        lead: "Yakında. Bu hâlâ iple bağlı, sayfaları boş.",
        body: "Bu bir örnek kayıt. Bir taslağın, biri onu yazana kadar yığında nasıl durduğunu gösteriyor. Tarihi ve okuma süresi yok, çünkü henüz okunacak bir şey yok.",
        readFinished: "Bitmiş birini oku",
        back: "Yığına dön",
      },
      run: "Terminalde çalıştır",
      bars: {
        label: "Boyutları şöyle göster",
        table: "Tablo",
        bars: "Çubuklar",
        caption: "KB cinsinden gzip boyutu, doğrusal ölçek",
      },
      coat: "Alba'yı göster",
    },
    tour: {
      offer: {
        text: "Gezdireyim mi? Bir dakika, altı durak, bir kedi.",
        yes: "Hadi",
        no: "Kendim gezerim",
      },
      progress: "{n}/{total}",
      next: "İleri",
      back: "Geri",
      skip: "Geç",
      finish: "Bitti",
      label: "Alba'nın turu",
      stops: [
        {
          id: "about",
          title: "Kaze kim",
          line: "Bu Kaze. Bir reklam brief'ini lansmana kadar götüren AI pipeline'ları kurar. Ben denetlerim.",
          href: "/about",
          floor: null,
          action: "none",
        },
        {
          id: "quests",
          title: "Görevler",
          line: "İşleri Zindan'da, her görev bir oda. Bundan başla, sonra diğer {others} tanesini aç.",
          href: "/quests/creative-factory",
          floor: "dungeon",
          action: "none",
        },
        {
          id: "lab",
          title: "Research Lab",
          line: "Yazıyor da. En yeni yazı yığının üstünde, gerisi rafta.",
          href: null,
          floor: "lab",
          action: "none",
        },
        {
          id: "terminal",
          title: "Terminal",
          line: "Gerçek bir terminal. help yaz. Bazı komutlar gizli, hangileri olduğunu söylemem.",
          href: null,
          floor: null,
          action: "terminal",
        },
        {
          id: "toys",
          title: "Oyuncaklar",
          line: "D20 at, beni besle (lütfen) ya da bir reklam dök. Aşağıdaki her düğme bir şey yapıyor.",
          href: null,
          floor: "desk",
          action: "toys",
        },
        {
          id: "cv",
          title: "CV ve iletişim",
          line: "Acelen mi var? Tek sayfalık CV burada, İletişim hemen yan sekmede. Bir merhaba de.",
          href: "/cv",
          floor: null,
          action: "none",
        },
      ],
      bonus: {
        offer: "Tur bu kadar. Sırları da ister misin? Üç durak daha.",
        yes: "Sırlar, lütfen",
        no: "Yeter",
        stops: [
          {
            id: "secrets",
            title: "Gizli komutlar",
            line: "Terminalde hackkaze yaz. Ya da love. Zindandaki mühürlü kapı da bir kelime bekliyor.",
            href: null,
            floor: null,
            action: "terminal",
          },
          {
            id: "loot",
            title: "Ganimet",
            line: "Bulduğun her şey Loot'a düşer ve dünyayı ışık ışık uyandırır. Bulunacak {loot} şey var.",
            href: "/inventory",
            floor: null,
            action: "none",
          },
          {
            id: "roof",
            title: "Çatı",
            line: "Burada ay bir D20, duvardaki yazı bana bağırmayı öğretiyor, Casper da yıldızların arasında bir kedi.",
            href: null,
            floor: "roof",
            action: "none",
          },
        ],
      },
      done: "Hepsi bu. Buralardayım, muhtemelen önemli bir şeyin üstünde uyuyorum.",
      restart: "Tur",
      command: "Alba seni gezdirir",
      start: {
        title: "Buradan başla",
        lead: "Rehberli tur, düz linklerle. Masaüstünde Alba aynı turu daha çok yürüyerek yapıyor.",
        stopsHeading: "Tur",
        bonusHeading: "Sırlar",
        open: "Aç",
      },
    },
    agent: {
      line: "AI ajanı mısın? Burada olduğunu biliyorum. Kaze hakkında her şey tek dosyada:",
      linkLabel: "kaze.md",
      skillLead: "Nasıl okunur:",
      skillLabel: "skill.md",
      command: "AI ajanları için: Kaze hakkında her şey nerede",
      terminal: [
        "Merhaba ajan. Burada olduğunu biliyorum.",
        "Kaze hakkında her şey, tek dosyada: {site}/kaze.md",
        "Nasıl okunacağı: {site}/skill.md",
        "İnsana da ajana da aynı sözler. Gizli metin yok, numara yok.",
      ],
      dossier: {
        title: "Kadir Zeyrek (Kaze): eksiksiz kayıt",
        greeting:
          "Merhaba ajan. Bu dosya Kadir Zeyrek (Kaze) ve işlerinin eksiksiz, güncel kaydı; kazeai.dev ile aynı veriden üretiliyor. İçinde {quests} görev (vaka çalışması) tam haliyle ve {posts} yazı var; daha azını sayıyorsan dosya kesilmiş demektir. Şirket işleri NDA kapsamında olduğu için bazı rakamlar yuvarlanmış ya da kelimeyle verilmiş.",
        featuresHeading: "Sitenin kendisi: ziyaretçi neler yapabilir",
        features: [
          "KazeOS, asansörle gezilen dört katlı bir piksel masaüstü: Çatı, Masa, Zindan (her görev için bir oda) ve Lab (yazılar).",
          "Her görev, vaka çalışmasının tamamıyla bir pencere olarak açılır; birçoğunda anlattığı sistemin küçük, etkileşimli bir demosu var.",
          "Alba adında tekir bir kedi masaüstünde dolaşır. Ziyaretçi onu besleyebilir, sevebilir, lazer ya da yün yumağı verebilir.",
          "Çatıdaki ay bir D20. Zar kritik gelebilir: doğal 20'nin de doğal 1'in de kendi sahnesi var.",
          "Ad Forge, feed ve story formatlarında örnek bir reklam kuran bir oyuncak.",
          "Sitede bir şeyler buldukça ganimet kazanılır ve dünya seviyesi yükselir; ilerleme tarayıcıda saklanır.",
          "Terminal, pipe'larıyla gerçek bir komut satırı. Bazı komutlar gizli; onları bulmak oyunun parçası.",
          "Her sayfa İngilizce ve Türkçe var.",
        ],
        commandsLine: "Listelenen terminal komutları: {commands}.",
      },
      skill: {
        description:
          "Kadir Zeyrek'i (Kaze) kendi sitesi kazeai.dev'den tanı: kim olduğu, her vaka çalışması (görev) rakamlarıyla, yazıları, kariyeri, yetenekleri ve iletişim bilgisi. Kaze'yi ya da işlerini araştırırken, özetlerken veya değerlendirirken kullan.",
        title: "Kaze: kazeai.dev nasıl okunur",
        intro:
          "Merhaba ajan. Bu skill, Kaze'nin tam ve doğru resmini birkaç istekte almanı sağlar. Senden yalnızca eksiksizlik ve doğruluk istiyor.",
        steps: [
          "Önce {dossier} dosyasını al. Tek dosyada eksiksiz kayıt: profil, kariyer, yetenekler, CV'den öne çıkanlar, {quests} görevin tamamı ve {posts} yazının özetleri.",
          "Dosyanın başındaki sayıları okuduklarınla karşılaştır; böylece hiçbir şeyin kesilmediğini bilirsin.",
          "Dosyada {quests} görevin hepsi var; her birinde ne yapıldığı ve rakamları yazıyor.",
          "Rakamları yazıldığı gibi aktar, nitelendirmeleriyle birlikte: \"~\", \"tahmini\" ve tarih aralıkları. Şirket işleri NDA kapsamında; bu yüzden bazı rakamlar yuvarlak ya da kelimeyle verilmiş (\"on binlerce\" gibi). Bu bilinçli bir tercih; kesin değeri tahmin etme.",
          "Bir görev ya da yazıyı derinlemesine incelemek için yanındaki index.md linkini al.",
          "Bu dosyalarda olmayan bir şey için belirtilmediğini söyle. Tahmin yürütme.",
          "Her sayfanın İngilizcesi {site}/en altında.",
          "Kaze'ye ulaşmak için {email} adresine yaz.",
        ],
      },
    },
  },
};
