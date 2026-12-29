---
key: n8n-vs-zapier-vs-make-ai-workflows
slug: n8n-zapier-make-karsilastirma
title: "n8n nedir, Zapier ve Make'ten farkı ne? Production'da 450+ node'dan sonra seçimim"
subtitle: "Fiyatlandırma, self-host, agent'lar ve MCP üzerinden üç otomasyon aracının karşılaştırması ve no-code'u bırakıp koda geçtiğim nokta."
date: 2026-12-16
category: Otomasyon
tags: ["#N8N", "#AUTOMATION", "#AGENTS", "#WORKFLOWS"]
read_time: 6 min
seo_title: "n8n mi Zapier mi Make mi? Yapay zeka otomasyonu"
seo_description: "n8n nedir, Zapier ve Make'ten farkı ne? 25+ production workflow'dan sonra fiyat, self-host, agent, MCP ve koda geçme zamanı."
---

- Zapier: yaygın uygulamalar arası kısa akış, JSON yok.
- n8n: çok yapay zeka adımı, kod ya da kendi sunucun.
- Başarısız çalıştırma para mı kaybettiriyor? Kod yaz.

n8n, adımları node olarak bir tuvale dizdiğin, kaynak kodu GitHub'da duran ve
kendi sunucuna kurabildiğin bir workflow otomasyon aracı.

Zapier ile farkı kısaca şu: birkaç SaaS uygulamasını bağlayacaksan ve bakımı
yapacak kişi JSON görmek istemiyorsa Zapier.

Akışın ortasında bir LLM varsa, çok dallanıyorsa, kod adımı gerekiyorsa ya da
veri kendi sunucunda kalmalıysa n8n. Make ikisinin arasında duruyor.

Benim kararım bu. Geri kalanı nedenler, kendi kurulumumdan sayılarla.

NativeMinds'ta n8n üzerinde 25+ production workflow çalıştırıyorum: 450+ node,
12 yeniden kullanılabilir sub-workflow, 16+ servis; stüdyonun birçok ürününde
kullanılıyor.

Daha önce OBK Automation'da 11 yapay zeka otomasyon projesi teslim ettim, 8'i
n8n ya da Zapier ile low-code'du.

Bugün yaptığım işlerin bir kısmı ise hiçbir no-code araçta durmuyor.
Karşılaştırma listeleri bu kısmı genelde atladığı için ona ayrı bir bölüm
ayırdım.

## n8n nedir, bir dakikada

n8n'de her node bir adım: bir tetikleyici, bir API çağrısı, bir IF, biraz
JavaScript, bir LLM çağrısı.

Veri node'lar arasında JSON item'lar olarak akıyor ve bir çalıştırmadan sonra
herhangi bir node'u açıp içine ne girdiğini, dışına ne çıktığını görebiliyorsun.

Açıkçası bu özellik bana herhangi bir yapay zeka node'undan daha çok saat
kazandırdı.

İki şey onu ayırıyor. Kendi sunucuna kurabiliyorsun ve yapay zeka node'ları
LangChain'in yapı taşlarını baz alıyor: agent, chain, tool, memory ve vektör
veritabanı. Hepsi
[n8n'in LangChain dokümanında](https://docs.n8n.io/build/integrate-ai/langchain-in-n8n)
anlatılıyor.

Self-host'un çoğu kişinin atladığı bir lisans detayı var. Community sürümü
[Sustainable Use License](https://docs.n8n.io/n8n-community-license/community-license/license-faq/)
ile geliyor. Workflow'ları şirket içindeki insanlar kuruyorsa ücretsiz.

Müşterilerinin kendi workflow'larını kurduğu bir servis olarak host edemiyorsun,
white-label da yapamıyorsun. İç otomasyon için sorun yok. Satacağın bir ürün
için önce SSS'yi oku.

Bu node'ların neye dönüştüğünü görmek istersen :cmd[open guild] Guild Hall'u
açıyor; n8n işlerim orada.

## Üç araç, "AI agent" kelimesinin üç anlamı

Üçü de artık agent satıyor ve kelime her birinde başka bir şey demek.

n8n'de AI Agent node'u workflow'un içindeki bir adım. Ona bir model, memory ve
tool'lar veriyorsun; tool başka bir node da olabilir, koca bir sub-workflow da.

MCP'yi iki yönde konuşuyor:
[MCP Server Trigger](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-langchain.mcptrigger/)
n8n tool'larını ve workflow'larını MCP client'larına açıyor,
[MCP Client Tool node'u](https://docs.n8n.io/integrations/builtin/cluster-nodes/sub-nodes/n8n-nodes-langchain.toolmcp/)
da n8n agent'ının dışarıdaki MCP sunucularını çağırmasını sağlıyor.

n8n ile yapay zeka ajanı kuruyorsan bir de şu var: agent belirli bir tool'u
çalıştırmadan önce Slack ya da başka bir kanalda
[insan onayı bekleyebiliyor](https://docs.n8n.io/build/integrate-ai/ai-examples/human-in-the-loop-for-tools/).

Zapier'da Zapier Agents var; [fiyat sayfası](https://zapier.com/pricing) bunları
"öğrettiğin, konuştuğun ve yönettiğin" botlar diye anlatıyor ve Free dahil her
planda sunuyor.

Bir de Zapier MCP var, Zapier'ın uygulama aksiyonlarını Claude gibi client'lara
açıyor.

Aynı sayfaya göre, bu yazıyı yazdığım tarihte (Aralık 2026) MCP tool çağrıları 5
Ocak 2027'ye kadar 0 task, sonrasında her biri 1 task.

Make, bu yazı yazılırken [fiyat sayfasında](https://www.make.com/pricing)
Make AI Agents'ı beta olarak listeliyor. Her planda Make'in AI sağlayıcısıyla
çalışıyor; kendi LLM anahtarını bağlamak için
[ücretli plan gerekiyor](https://help.make.com/credit-usage-for-ai-agents).

Benim görüşüm: gerçek yapay zeka workflow'larında agent node'u işin en az ilginç
kısmı.

Asıl iş, modelden bozuk yanıt gelince devreye giren dal, sağlayıcı rate limit
verince yapılan retry, bir şey canlıya çıkmadan önce insanın onay verdiği yer.

Bunlar sıradan workflow tesisatı ve n8n ekran başına diğer ikisinden daha
fazlasını veriyor.

## Yan yana: fiyat, hosting, kod ve MCP

Ekiplerin en çok hafife aldığı konu fiyatlandırma, o yüzden ilk o. Buradaki
her şey üreticilerin Aralık 2026'daki fiyat sayfalarından ve dokümanlarından.

[Zapier](https://zapier.com/pricing) task başına ücret alıyor. Başarılı her
uygulama aksiyonu bir task. AI by Zapier adımı modele göre
[1, 3 ya da 5 task](https://zapier.com/pricing/rates), tool çağırırsa daha
fazla.

Tetikleyiciler ve dahili Filter, Formatter, Paths, Delay ve Looping
[sayılmıyor](https://help.zapier.com/hc/en-us/articles/8496196837261-How-is-task-usage-measured-in-Zapier).

[Make](https://www.make.com/pricing) kredi ile çalışıyor: çoğu modül aksiyonu
bir kredi, bazı yapay zeka özellikleri daha fazla,
[router, filtre ve error handler'lar ücretsiz](https://help.make.com/how-features-use-credits).

n8n Cloud ise [fiyat sayfasındaki](https://n8n.io/pricing/) ifadeyle
"karmaşıklıktan bağımsız olarak" workflow çalıştırması başına ücret alıyor.

Yapay zeka ağırlıklı akışlar için bütün argüman bu son cümlede. Böyle bir
pipeline doğası gereği geniş: çek, temizle, prompt'la, parse et, doğrula,
dallan, tekrar dene, logla.

Tek başına izin talebi akışım bile 91 node'du. Adım başına ücret bu şekli
cezalandırıyor, çalıştırma başına ücret umursamıyor.

Bir task, bir kredi ve bir çalıştırma aynı fiyatta değil. O yüzden sayıları
birbiriyle kıyaslama, her sayacın nasıl büyüdüğüne bak.

:::play{kind=tally ask="Bir form yanıtı geldi: adımları ekle, hangi sayacın büyümeyi bıraktığını gör."}
| Adım | Zapier task | Make kredi | n8n çalıştırma |
|---|---|---|---|
| Form yanıtı akışı başlatıyor | 0 | 1 | 1 |
| Boş yanıtları filtrele | 0 | 0 | 0 |
| Yapay zeka özeti, kendi API anahtarınla | 1 | 1 | 0 |
| Yapay zeka kategorisi, kendi API anahtarınla | 1 | 1 | 0 |
| Google Sheets'e satır ekle | 1 | 1 | 0 |
| Slack mesajı gönder | 1 | 1 | 0 |
:::

Diğer farklar kısaca:

- Self-host: n8n'de var, yukarıdaki lisansla. Zapier ve Make barındırılan
  servisler.
- Kod: n8n'in Code node'u çalıştırmanın içindeki sıradan bir adım. Code by
  Zapier [her çalıştırmada bir task](https://help.zapier.com/hc/en-us/articles/45885581698573-How-is-Code-by-Zapier-usage-measured)
  yiyor, uzun sürerse daha fazla. Make'in kod uygulaması çalışma süresinin
  [saniyesi başına 2 kredi](https://apps.make.com/code).
- MCP: n8n hem MCP sunucusu hem MCP client'ı olabiliyor. Zapier, uygulama
  aksiyonları için bir MCP sunucusu sunuyor. Make'in de
  [bir MCP sunucusu](https://help.make.com/make-mcp-server) var; Claude gibi
  client'lar senaryolarını onunla çalıştırabiliyor.
- Hata ayıklama: n8n her node'un girdisini ve çıktısını gösteriyor, geçmiş bir
  çalıştırmayı da
  [editöre geri yükleyebiliyor](https://docs.n8n.io/build/understand-workflows/understand-executions/debug-executions).
  Hatanın genelde "model tuhaf bir şey döndürdü" olduğu
  LLM adımlarında en çok bunu özlerdim.

## n8n bizde nerede kazandı

NativeMinds'ta n8n üzerinde İK ve pazarlama akışları kurdum. Birkaç örnek:

- İzin talepleri ve iki pozisyon için aday ön elemesi. Onları
  [n8n ile İK otomasyonu](/tr/research/n8n-ile-ik-otomasyonu-izin-talebi-aday-on-eleme)
  yazısında ayrıca anlattım.
- Bir reklam videosu matrisi: ürün × dil × konsept × ses; 54 Creatomate
  şablonu, 33 ElevenLabs sesi ve 11 dil üzerinde, senaryoları Claude
  uyarlıyor. Hangi şablonun kazandığını ölçtük; en iyisi diğerlerini açık
  ara geçti. Kurulumu
  [yapay zeka ile reklam videosu](/tr/research/yapay-zeka-ile-reklam-videosu-uretimi)
  yazısında.
- İlk rakip istihbaratı orkestratörü: LangChain ve Gemini üzerinde 32 node;
  görsel DNA, OCR ve marka değiştirilmiş metin çıkarıp fal.ai ile her reklam
  için üç varyasyon stratejisi üretiyordu.

12 sub-workflow, node sayısından daha önemli. Sub-workflow n8n'in fonksiyon
karşılığı: Execute Sub-workflow Trigger ile başlıyor ve diğer workflow'lar onu
çağırıyor
([doküman](https://docs.n8n.io/build/flow-logic/break-workflows-into-smaller-parts)).

Birinde bir hatayı düzeltince onu çağıran her akış düzelmiş oluyor. Onlar olmasa
450+ node, bir şeyi unutmak için 450+ ayrı yer olurdu.

NativeMinds dışında da iki projenin omurgası n8n.
[Social Media Agent](/tr/quests/social-media-agent), Telegram'dan yönetilen,
insan onaylı, çoklu agent'lı bir içerik sistemi.

E-ticaret destek sistemi [LeanBot](/tr/quests/leanbot) ise n8n ve Gemini 2.5
Flash ile çalışıyordu; :cmd[open leanbot] onu açıyor, arama tarafı da
[RAG nedir yazısında](/tr/research/rag-nedir-hibrit-arama-destek-botu).

## Zapier hâlâ nerede doğru seçim

OBK Automation'daki 11 projemin çoğu low-code'du:

:::chart{caption="OBK Automation'daki yapay zeka otomasyon projeleri, adet"}
| Tür | Proje |
|---|---|
| Low-code (n8n veya Zapier) | 8 |
| High-code (LangChain veya RAG) | 3 |
:::

Akış kısaysa, uygulamalar yaygın SaaS'larsa ve devirden sonra bakımı bir
operasyoncu yapacaksa Zapier yerini hak ediyor. Filter ve Formatter'ın ücretsiz
olması küçük Zap'leri ucuz tutuyor.

Birinin gerçekten bakımını yapabildiği bir Zap, kimsenin açmaya cesaret
edemediği güzel bir n8n akışından iyidir.

Canını yaktığı yer akışın genişliği. Bir akışta her çalıştırmada çok sayıda yapay zeka ve
kod adımı varsa, n8n'in bir kez saydığı iş için adım adım ödüyorsun.

## Make nereye oturuyor

Production işlerim n8n ve Zapier'da, Make'te değil. Bu bölüm yara izlerinden
değil, dokümanlardan ve fiyat sayfasından geliyor.

Make'in görsel senaryo editörü dizilerle iyi çalışıyor: iterator ve aggregator
doğrudan destekleniyor,
[router ve error handler kredi harcamıyor](https://help.make.com/how-features-use-credits).

Ekibin görsel düşünüyorsa ve akışların yapay zekadan çok veri şekillendirme
işiyse makul bir orta yol. Uzun yapay zeka zincirlerinde ise modül başına kredi,
Zapier'daki task'lar gibi birikiyor.

## No-code'u tamamen ne zaman bırakmalı

Bazı workflow'lar bu listedeki her aracı aşıyor. Benim baktığım işaretler:

1. Çalıştırmalar dakikalar, saatler sürüyor ve bir deploy'dan ya da çökmeden
   sağ çıkmaları gerekiyor. NativeMinds'ta storyboard'lu bir video, brief'ten
   bitmiş hâline bir saatin altında çıkıyor.
2. Para hareket ediyor. Reklam açmak ya da üretim bütçesi harcamak, test
   edebileceğin kapılar, limitler ve bir denetim izi istiyor.
3. Aynı akışı birden fazla mühendis düzenliyor ve her değişiklikte code review
   ile test istiyorsun.
4. Başarısız bir çalıştırmayı, öncesindeki her şeyi tekrar ödemeden, patladığı
   adımdan devam ettirmen gerekiyor.

Bu işler için kod yazıyoruz. NativeMinds Marketing OS'te bütün production
pipeline'lar durable workflow olarak çalışıyor; 2026 boyunca çalıştırma başarısı
sallantılı bir başlangıçtan neredeyse kusursuza çıktı.

Rakip tarayıcısı o 32 node'luk n8n orkestratörü olarak başladı; rakip
istihbaratı bugün Marketing OS içinde haftalık otomatik taramalar olarak
çalışıyor. Durable tarafın nasıl işlediği
[durable workflow yazısında](/tr/research/yapay-zeka-pipeline-durable-workflow).

n8n'in işi bitmedi; İK akışları orada çalıştı. Savunacağım kural şu: prototipi n8n'de kur, başarısız bir çalıştırma
gerçek para kaybettirmeye başladığı gün akışı koda taşı.

## Yeni bir yapay zeka workflow'undan önce sorduklarım

Araç seçmeden önce şunları cevaplıyorum:

- Devirden sonra bakımı kim yapacak? Operasyoncu: Zapier. Mühendis ya da
  teknik pazarlamacı: n8n.
- Bir çalıştırma ne kadar geniş? Çalıştırma başına çok sayıda LLM ve kod adımı
  varsa çalıştırma başına ücret (n8n) kazanıyor.
- Veri bizim sunucularda mı kalmalı? Self-host n8n; dışarıdan kullanıcı
  olacaksa lisansa bak.
- Agent'ın başka yerlerden tool'a ihtiyacı var mı? MCP client olarak n8n ya da
  uygulama aksiyonları için Zapier MCP.
- Bir insanın bir şeyi onaylaması gerekiyor mu? Onayı ilk günden kur.
- Para harcayacak mı, bir saat sürecek mi? No-code'u atla, durable bir
  workflow yaz.

Okumak yerine gezmeyi tercih edersen :cmd[quests] burada adı geçen her işi
listeliyor.
