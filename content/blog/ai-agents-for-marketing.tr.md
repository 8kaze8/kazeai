---
key: ai-agents-for-marketing
slug: pazarlamada-yapay-zeka-ajanlari
title: "Yapay zeka ajanı nedir? Pazarlamada canlıda çalışan dört agent ve frenleri"
subtitle: "Kural bekçisi, hakem, gözcü ve alternatif agent'ı: gerçek bir pazarlama ekibinde her biri ne yapıyor, neye asla dokunamıyor."
date: 2026-12-16
category: AI Agent'ları
tags: ["#AGENTS", "#ADS", "#AUTOMATION"]
read_time: 5 min
seo_title: "Pazarlamada yapay zeka ajanları: gerçekte ne yapar?"
seo_description: "Yapay zeka ajanı nedir? Canlı sistemden örneklerle: birçok reklam hesabını izleyen kural motoru, kreatif hakemi, rakip gözcüsü ve insanda kalan kararlar."
---

- Yapay zeka ajanı veri okur, karar verir, sınırlı yetkiyle iş yapar.
- Önce freni kur: shadow mode, aksiyon limiti, kill-switch.
- Bütçe, yayın ve marka kararı insanda kalır.

Yapay zeka ajanı (AI agent), bir döngü içinde çalışan programdır: veri okur (reklam metrikleri, kreatifler, rakip reklamları), kurallara ya da bir modele göre karar verir ve yetkisi sınırlı araçlarla aksiyon alır.

Pazarlamada işe yarayanlar sıkıcıdır. Belli aralıklarla izler, puanlar, raporlar. Bütçeye yine bir insan karar verir.

Bunu tevazu olsun diye söylemiyorum, tasarım böyle.

NativeMinds en çok kitUP'la bilinen bir app stüdyosu; ben de şirket içi Marketing OS'in co-lead mühendisiyim. Meta ve TikTok'ta 20'den fazla dilde reklam çıkıyoruz.

Bu yazıda o sistemden dört agent'ı ve her birinin arkasındaki freni anlatıyorum.

## Yapay zeka ajanı nedir, ne değildir

Ayrımı Anthropic'in [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) yazısından alıyorum. Workflow'larda LLM'ler ve araçlar önceden yazılmış kod yollarıyla yönetiliyor.

Agent'larda ise LLM kendi sürecini ve araç kullanımını dinamik olarak kendisi yönetiyor.

Pazarlamada "agent" diye anlatılanların çoğu, yanına chatbot eklenmiş workflow'lar. Bunda sorun yok.

Aşağıda anlattıklarımın yarısı da workflow tarafına daha yakın; havalı görünmektense doğru söylemeyi tercih ederim.

Her gün onunla çalışacak bir ekip için benim tanımım üç parçalı. Birincisi, hatırlayınca değil, bir takvime ya da tetikleyiciye göre döngüde çalışıyor.

Yetkili tool'larla iş yapıyor ve yazabildiğinden fazlasını okuyabiliyor. Bir de freni var: mühendisi aramadan durdurulabiliyor.

Biri eksikse elindeki şey bir script ya da demo. Hafta sonu ikisini de başıboş bırakmam.

Dördünün ne sıklıkla uyandığı:

:::chart{caption="Agent başına, iki çalışma arasındaki dakika"}
| Agent | Dakika |
|---|---|
| Sentinel (kural bekçisi) | 15 |
| Alternatif agent'ı | 120 |
| Verdict motoru (hakem) | 360 |
:::

Gözcü haftalık ritimde çalışıyor, onun için ayrı bir grafik gerekirdi.

## Agent 1, kural bekçisi: Sentinel, 15 dakikada bir

Sentinel bizim kural motorumuz. 15 dakikada bir reklam seti ve kampanya metriklerini okuyor, VE/VEYA koşul gruplarıyla yazılmış kuralları değerlendiriyor, sonucu logluyor ve aksiyon alıyor.

Aksiyonlar bilerek az: bildir, ölçekle, durdur, başlat. Birçok reklam hesabında binlerce reklam seti ve kampanyayı kapsıyor.

Meta'nın da [Marketing API içinde bir kural motoru](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-rules.md) var; zamanlanmış ve tetikleyiciyle çalışan kurallar destekleniyor. Tek hesap için başlangıç noktası olarak gayet makul.

Bizimki iki platformda birçok hesabı kapsadığı için kendi stack'imizde, verinin geri kalanının yanında yaşıyor.

Kural dili işin sıradan kısmı. Kopyalamaya değer olan, etrafındaki emniyetler: kill-switch, shadow mode, aksiyon limiti, kazanan koruması ve döngü freni.

Başka bir sisteme ilk shadow mode'u eklerdim. Kural karar veriyor, logluyor, hiçbir şeyi değiştirmiyor; sen de bir şey durdurulmadan önce bir yığın "durdururdum" kaydını okuyorsun.

Aksiyon limiti tek bir çalışmanın ne kadarına dokunabileceğini sınırlıyor. Kazanan koruması, kazanan kreatiflerin reklam setlerini hevesli bir durdurma kuralından uzak tutuyor.

Döngü freni de kuralların aynı nesneyi her turda bir ileri bir geri çevirmesini engelliyor.

UA ekibi kuralları Claude ile konuşarak yazıyor ve akış her seferinde aynı: plan, onay, uygula, geri al.

Sohbetle reklam yönetiminin ayrıntıları [Claude ve MCP ile Meta ve TikTok reklam yönetimi](/tr/research/claude-mcp-ile-meta-tiktok-reklam-yonetimi) yazısında, protokolün kendisi de [MCP nedir](/tr/research/mcp-nedir-model-context-protocol-rehberi) yazısında.

Portfolyodaki karşılığı [The Watchtower](/tr/quests/watchtower). Terminalde :cmd[open watch] yazarsan üç kural ve beş emniyetle oyuncak bir Sentinel turu atabilirsin.

## Agent 2, hakem: her kreatif 6 saatte bir yeniden puanlanıyor

Bir kreatifin hükmü bir kere yazılıp bırakılan bir gerçek değil. Salı günü kazanan görünen reklam cuma günü sıradan olabilir. Bu yüzden verdict motoru her kreatifi 6 saatte bir yeniden puanlıyor.

Çıktısı bir hüküm. Bütçe, bu stack'in her yerinde olduğu gibi, insanlarda. Hakem aynı zamanda denetlemesi en kolay agent türü: hükümlerini ekibin kendi görüşüyle yan yana koyup farkları tartışabiliyorsun.

Kreatif analizi tarafının, yani on binlerce kreatif üzerindeki 565 etiketlik taksonominin ayrı bir yazısı var: [Creative DNA ile reklam kreatifi analizi](/tr/research/reklam-kreatif-analizi-creative-dna).

Buradaki ders her yerde ucuza uygulanabilir. Aksiyon alan bir agent kurmadan önce hüküm veren bir agent kur ve insanların onun hükümlerine katılıp katılmadığına bak.

## Agent 3, gözcü: haftalık rakip taramaları

Rakip reklam takibi kimsenin yapmak istemediği ama herkesin ihtiyaç duyduğu iş.

Bizde zamanlanmış taramalarla çalışıyor: yüzlerce aktif rakip, dağ gibi birikmiş reklam; Meta, Google ve TikTok'ta her hafta otomatik taramalar.

İlk versiyonu n8n üzerindeydi: Manifest V3 bir Chrome eklentisi Facebook Ad Library verisini yakalıyordu, 32 node'luk bir LangChain ve Gemini orkestratörü de her reklamın görsel DNA'sını çıkarıyor, OCR yapıyor, metni kendi markamıza uyarlıyor ve fal.ai ile reklam başına üç varyasyon stratejisi hazırlıyordu.

Hikâyesi [The Scrying Pool](/tr/quests/scrying-pool) sayfasında; istersen :cmd[open scrying] yazıp suya dokun.

Gözcünün freni Sentinel'inkinden farklı. Reklam hesabını bozamıyor, yani risk gürültü. O kadar reklamı kimse okumaz. Gözcü, bakmaya değer kısa bir listeyle bittiğinde işe yarıyor.

## Agent 4, alternatif agent'ı: çoğu zaman raporlanacak bir şey yok

Bu agent 2 saatte bir çalışıp önermeye değer alternatifler arıyor. Çoğu çalışma boş dönüyor.

Yazıdaki en sevdiğim gerçek bu: yüzlerce çalışmada, çalışma sayısından çok daha az alternatif üretti. Her seferinde bir şey bulan agent, uydurmayı öğrenmiş demektir.

Böyle bir agent tasarlarken "raporlanacak bir şey yok" sonucunu baştan geçerli, loglanan, sıkıcı bir çıktı say.

## İnsanda kalanlar: bütçe, marka, son onay

Bizim stack'te bunlara hiçbir agent karar vermiyor:

1. Bütçe. Sentinel kendi kuralları ve limitleri içinde ölçekleyebiliyor; bütçeyi belirlemek bir insanın kararı.
2. Neyin yayına çıkacağı. Yayını sistem planlıyor, süreli bir kodla bir insan onaylıyor. O zincir [reklamları insan onayıyla nasıl otomatik yayına alıyoruz](/tr/research/insan-onayli-reklam-otomasyonu) yazısında.
3. Marka adına ne çıkacağı. Pipeline'lar kreatif üretiyor ve yerelleştiriyor ([yerelleştirme](/tr/research/yapay-zeka-ile-reklam-yerellestirme), [video](/tr/research/yapay-zeka-ile-reklam-videosu-uretimi)); yayından önce bir insan onaylıyor.
4. Agent'ların kendi harcama limitleri. Üretken yapay zeka her çağrıda para harcıyor. Limitler, ledger ve kill-switch [yapay zeka maliyet kontrolü](/tr/research/yapay-zeka-maliyet-kontrolu) yazısında.

AWS Well-Architected Agentic AI Lens'in [AGENTSEC04-BP02, kritik kararlarda human-in-the-loop](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentsec04-bp02.html) maddesi bunu iyi anlatıyor: her aksiyonu insana yollarsan onay göstermelik bir imzaya döner, hiçbirini yollamazsan sınırsız özerklik elde edersin.

Önerdikleri başlangıç noktasına ben de katılıyorum: okuma işlemleri kendi başına ilerler, yazma işlemleri incelenir, para en sıkı yoldan geçer.

## Agent'ların hâlâ yetmediği yerler

İnsanların yazdığı kurallar çakışabiliyor. Makul iki kural aynı reklam seti için zıt şeyler isteyebilir ve döngü freni yoksa sırayla birbirinin yaptığını bozarlar. Bunu görmenin en ucuz yeri shadow mode.

Agent kötü veriyi de düzeltmiyor. Bir metrik geç ya da yanlış gelirse kural bekçisi yanlış sayılarla gönül rahatlığıyla aksiyon alır. Bunu prompt çözmez, veri hattı çözer.

Bir de benimsenme yavaş ilerliyor.

[BCG'nin 300 CMO ile yaptığı 2026 anketine](https://www.prnewswire.com/news-releases/mind-the-marketing-gap-most-cmos-say-ai-is-transforming-marketing-but-few-are-using-it-to-transform-their-own-function-302799517.html) göre CMO'ların yalnızca %8'i birden fazla agent'ın özerk çalıştığı kampanyalar yürütüyor; BCG çözmesi en zor sorunun yetenek açığı olduğunu söylüyor.

Döngüyü kurmak hızlı; ekibin güvenini kazanmak daha uzun sürüyor.

## Bir pazarlama ekibinin kuracağı ilk agent

Ekibinde henüz hiç agent yoksa para harcayan bir agent'la başlama. Shadow mode'da çalışan bir hakemle ya da bekçiyle başla:

1. Ekibinin tekrar tekrar verdiği tek bir kararı seç, mesela "X harcayıp hiç dönüşüm getirmeyen reklam setlerini durdur".
2. Bunu bir kural olarak yaz ve 15 dakikada bir shadow mode'da, sadece loglayarak çalıştır.
3. İki hafta boyunca onun logunu insanların gerçekte yaptıklarıyla karşılaştır.
4. Bir kill-switch ve aksiyon limiti ekle, sonra bildirim göndermesine izin ver.
5. Ancak bundan sonra aksiyon almasına izin ver ve bütçe kararlarını insanda tut.

:::play{kind=order ask="İlk agent'ın reklam setlerini durduracak: bu yetkiyi hangi sırayla kazanır?"}
1. Ekibinin tekrar tekrar verdiği bir kararı kural olarak yaz

   Yazılı kural yoksa çalıştıracak da kontrol edecek de bir şey yok.
2. Kuralı shadow mode'da, sadece loglayarak çalıştır

   Neyi durduracağını söylüyor. Hiçbir reklam seti değişmiyor.
3. İki haftalık logu insanların yaptıklarıyla karşılaştır

   Önce log lazım. Farklar, kuralla ekibin nerede ayrıştığını gösterir.
4. Log tutuyor: kill-switch ve aksiyon limiti ekle, sonra bildirim göndermesine izin ver

   Agent bir şeye dokunabilmeden önce fren yerinde olmalı.
5. Reklam setlerini kendi başına durdurmasına izin ver

   En son, çünkü kural kontrol edildi ve fren yerinde. Bütçe yine insanlarda.
:::

Önce freni kur. Döngü işin kolay kısmı.
