---
key: meta-tiktok-ads-claude-mcp
slug: claude-mcp-ile-meta-tiktok-reklam-yonetimi
title: "Claude ve MCP ile Meta, TikTok reklam yönetimi: sohbetten başlatılan yayınlardan öğrendiklerimiz"
subtitle: "Meta ve TikTok artık reklam MCP sunucusu sunuyor. Biz neden ikisini de kendi MCP katmanımızdan yönetiyoruz, agent orada neyi yapabilir ve bütçe neden insanda kalır."
date: 2026-12-16
category: MarTech
tags: ["#MCP", "#ADS", "#AGENTS"]
read_time: 5 min
seo_title: "Claude ve MCP ile Meta, TikTok reklam yönetimi"
seo_description: "Meta reklam otomasyonu artık MCP ile mümkün. Neden resmî sunucular yerine kendi MCP katmanımızı kullanıyoruz: onay kapıları, geri alma, tek araç seti."
---

- Meta'nın da TikTok'un da artık resmî reklam MCP sunucusu var.
- Biz ikisini kendi katmanımızdan, kendi kapılarımızla yönetiyoruz.
- Bütçeyi agent uygular, rakamı insan seçer.

Meta reklam otomasyonuna 2026'da giren yeni parça MCP: Claude gibi bir AI agent, Model Context Protocol üzerinden raporları okuyup kampanya, ad set ve reklam açıp düzenleyebiliyor.

Meta barındırdığı Ads MCP sunucusunu [Temmuz 2026'da geliştiricilere açtı](https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/), TikTok da Mayıs'ta [kendi sunucusunu duyurdu](https://digiday.com/marketing/tiktok-launches-mcp-server-to-let-ai-agents-run-campaigns/). Bağlamak işin kolay kısmı. Zor olan, agent'a hangi işleri bırakacağına karar vermek.

NativeMinds'taki UA (user acquisition) ekibimiz bu kararı canlıda veriyor. Yüzlerce reklam yayını Claude'la konuşarak başlatıldı; ekip bütçe ve durum değişikliklerini de her gün aynı yoldan yapıyor.

Bunların hepsi resmî sunuculardan değil, kendi yayın pipeline'ımızın üstündeki kendi MCP katmanımızdan geçiyor. Aşağıda ikisini karşılaştırıyorum, sonra da neyi agent'a hiç bırakmadığımızı anlatıyorum.

## Meta ve TikTok 2026'da MCP sunucusu çıkardı

Meta'nın [Ads MCP sunucusu](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview) Meta tarafından barındırılıyor ve MCP destekleyen her agent'la çalışıyor. Okuma tarafında raporlar, sinyal sağlığı, hesap aktivite logu, mevcut A/B testleri ve lift çalışmaları var.

Yazma tarafında kampanya, ad set ve reklam açıp düzenleyebiliyor; katalog ve test de oluşturabiliyor. Yeni kampanya, ad set ve reklamlar [duraklatılmış olarak açılıyor](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-tools-ad-creation-and-management); AI istemcin yayına almadan önce sana soruyor.

Bu yazıyı yazdığım Aralık 2026 itibarıyla Meta [tool'ları kademeli açtığını](https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/) söylüyor, yani her hesapta her tool yok.

Başka işletmelerin hesaplarını kendi Meta uygulamasıyla yöneten ajanslar `ads_mcp_management` izni için gelişmiş erişime ihtiyaç duyuyor ve bu app review'dan geçiyor.

TikTok ise Mayıs'ta TikTok World'de bir Ads MCP sunucusu ve geliştirici araç seti duyurdu. Fikir şu: pazarlamacı kendi agent'ını bağlıyor, kampanyayı onunla planlıyor, yayınlıyor, optimize ediyor.

[Dokümanı](https://business-api.tiktok.com/portal/docs/tiktok-ads-mcp-server/v1.3) sunucuya artık TikTok for Business MCP Server diyor ve kampanya, rapor, katalog, hedef kitle derken yaklaşık 400 tool sayıyor.

Canlıda kullanmadım, o yüzden neyi yapamadığını yazmayacağım.

MCP'nin kendisi yeniyse kısa versiyonu
[MCP nedir](/tr/research/mcp-nedir-model-context-protocol-rehberi)
yazısında.

## Neden kendi katmanımızı kurduk

Resmî sunucular, Claude'u tek bir reklam hesabında denemek için iyi bir yol.

Ama her gün, iki platformda, ortak bir kreatif kütüphanesinden yayın açan bir ekip için kendi katmanımız, platform sunucusunun yapamadığı işleri yapıyor:

|                      | Resmî sunucu              | Kendi katmanın                                        |
| -------------------- | ------------------------- | ----------------------------------------------------- |
| Kurulum              | Bağlan, giriş yap         | Sunucuyu yaz, barındır, güvenliğini sağla             |
| Platform             | Her platform için ayrı    | Meta ve TikTok aynı tool'ların arkasında              |
| Kreatif kütüphanesi  | Ne yüklersen              | Etiketli, önceden onaylı kütüphanen                   |
| Yayın öncesi kontrol | Platformun doğrulaması    | Kendi kapıların, kendi sıranla                        |
| Denetim              | Platform aktivite logu    | Senin kontrol ettiğin kişi bazlı log                  |
| Geri alma            | Dokümanda bulamadım       | Her yazma işleminin içinde                            |
| Şirket kuralları     | Meta: hesap bazlı kurallar | Bizim tavanlarımız, isimlendirmemiz, kazanan koruması |

Sağdaki her satır, kendi katmanımızı tutmamızın bir sebebi. En büyüğü şu: bizim yayınlarımız sıfırdan başlamıyor.

NativeMinds'ta bir yayın, bir insan onaylarken birkaç dakika sürüyor ve canlıya çıkmadan bir kapı zincirinden (yetki, imza, tek kullanımlık kod…) geçiyor.

Onay kodlarıyla ve on binlerce yayınlanmış reklamla o pipeline ayrı bir yazının konusu: [insan onaylı reklam otomasyonu](/tr/research/insan-onayli-reklam-otomasyonu). Claude o kapıların yerine geçmiyor.

Onlara açılan yeni bir ön kapı; ekran, zamanlayıcı ve sohbet aynı kapıdan, aynı kurallarla geçiyor.

Platform sunucusu bizim onay kodlarımızı, kreatif DNA'mızı ya da korumaya söz verdiğimiz kazanan ad set'i bilemez. Bizim katmanımız üçünü de biliyor.

Tek platform, tek marka ve kreatifleri elle yüklüyorsan resmî sunucu yine iyi
bir ilk adım. Her gün ya da iki platformda yayın açmaya başladığında kendi
katmanını isteyeceksin.

## UA ekibi Claude'a gerçekte ne soruyor

İstekler küçük ve net. Aşağıdakiler birebir alıntı değil, temsilî örnekler:

- bu kreatif setini bu ürün için şu dillerde yayınla
- şu ad set'leri durdur
- bu kampanyanın bütçesini verdiğim rakama çek
- harcama kurulum olmadan fırlarsa beni uyaran bir kural yaz

Manşetlere yayınlar çıkıyor ama günlük işin çoğu, ortadaki iki madde gibi küçük düzenlemeler.

Sohbet arayüzü kendini tam orada amorti ediyor: tek bir bütçeyi değiştirmek için Ads Manager'da tıklayıp durmak yerine yönetici bir cümle yazıp planı onaylıyor.

## Onay döngüsü: plan, onay, uygula, geri al

Yayın da olsa, bütçe değişikliği de olsa, kural motorumuz Sentinel için yeni
bir kural da olsa her yazma işlemi dört adımdan geçiyor.

1. Plan: Claude tool'u çağırıyor, tool ne _yapacağını_ döndürüyor. Hangi
   nesneler, eski değerler, yeni değerler.
2. Onay: kişi okuyup onaylıyor. Onay yoksa değişiklik yok.
3. Uygulama: sunucu değişikliği o kişinin rolüyle yapıyor ve adıyla
   logluyor.
4. Geri alma: şirket Knowledge Base'i üzerinden yapılan yazmalarda 7 günlük
   geri alma penceresi var.

UA, Sentinel kurallarını da böyle yazıyor. Sentinel her 15 dakikada ad set ve kampanya metriklerini okuyor; bildirim atabiliyor, ölçekleyebiliyor, durdurabiliyor, başlatabiliyor.

Sohbetle yazılan bir kural da plan ve onaydan geçiyor, motorun arkasında da kill-switch, shadow mode ve aksiyon limiti duruyor.

O tarafın detayı [pazarlamada yapay zekâ ajanları](/tr/research/pazarlamada-yapay-zeka-ajanlari) yazısında; kuleyi doğrudan açmak istersen :cmd[open watch].

## Okuma ve yazma: agent'ın asla tek başına yapmadığı şey

Okuma ucuz ve güvenli, o yüzden cömertiz. Yazmada katıyız.

Aşmadığımız bir çizgi var: bütçeye insan karar verir. Claude bütçe değişikliğini uygulayabilir, ama rakamı bir insan verdikten ve planı onayladıktan sonra. Rakamı Claude seçmiyor.

Sentinel de ancak bir insanın yazdığı kurallar içinde, aksiyon limitinin içinde kalarak ölçekleyebiliyor. Kimse agent'a açık çek ve hedef ROAS verip gerisini şansa bırakmıyor.

:::play{kind=spot ask="Reklam agent'ına dört mesaj. Hangisi bütçe kararını ona bırakıyor?"}
- [ ] "Tarif uygulaması kampanyasını günde 80 dolara ayarla."

  Kampanyayı da rakamı da insan seçti. Agent sadece uyguluyor.
- [ ] "Dünkü harcamayı kampanya kampanya göster, en yüksek üstte."

  Bu sadece okuma. Para yer değiştirmiyor.
- [x] "Bugün hangisi iyi görünüyorsa ona daha çok para kaydır."

  Ne kadar ve hangi kampanyaya? İkisini de agent seçmek zorunda.
- [ ] "Bu kampanyanın bütçesini 50 dolardan 30 dolara indir."

  Paraya dokunuyor ama kararı insan zaten vermiş.
:::

Meta'nın tasarımı da aynı yönü gösteriyor.

Duyurudaki [agent kuralları](https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/), bir AI agent'ın belirli bir reklam hesabında ya da katalogda neyi yapıp neyi yapamayacağını tanımlıyor; örneğin bütçeye, kampanyaya ya da kreatife dokunmadan performans verisini okumak.

Meta, hesapları salt okunur ya da onay gerektiren modda başlatıp erişimi zamanla genişletmeyi de anlatıyor. Hangi yolu seçersen seç, ben de bu sırayı izlerdim.

Kurallar paraya tavan da koyabiliyor: mesela biri [%20'yi aşan her bütçe artışını reddedebiliyor](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-rules-best-practices). Şimdilik sınırlı erişimde, işletmende açık mı diye bak.

## Yetkiler: platform kuralları ve kendi rollerin

İki model farklı sorulara cevap veriyor.

Meta'nın kuralları hesaba bağlı: burada herhangi bir agent ne yapabilir. Bizim rollerimiz kişiye bağlı: bu insan, agent'ı üzerinden, bütün hesaplarda ve iki platformda ne yapabilir.

Tasarımcı ile UA yöneticisi farklı tool'lar görüyor ve audit log kimin neyi onayladığını tutuyor.

Muhtemelen ikisini de istersin. Platform kuralları dış sur; kendi
katmanında bir bug olsa bile son kontrol noktası. Kişi bazlı roller ise pazartesi
sabahı "bunu kim değiştirdi?" sorusunu cevaplayan şey.

## Beklemen gereken sınırlar

Erişim token'larının bir ömrü var ve agent bunu, bir çağrı ortasında patlayana kadar fark etmiyor. TikTok'un sunucusunda yetkinin kendisi [30 gün geçerli](https://business-api.tiktok.com/portal/docs/tiktok-ads-mcp-server/v1.3), sonra yeniden bağlanıyorsun.

Token sağlığını kullanırken değil, zamanlanmış bir job'la kontrol et.

[Meta](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/rate-limiting) da [TikTok](https://business-api.tiktok.com/portal/docs/rate-limits/v1.3) da API çağrılarını sınırlıyor. Her soruda hesabın tamamını
baştan okuyan geveze bir agent, zamanlanmış job'larının kotasını yiyor.
Okumaları cache'le.

Attribution, platformun kendi bakış açısı. Claude "en iyi ROAS bu ad set'te" dediğinde platformun atfettiği rakamı tekrar ediyor. İşe yarar ama gerçeğin kendisi değil.

Bu yüzden kendi kontrollerimizi de düzenli aralıklarla çalıştırıyoruz, böylece kimse sadece platformun bakışına bağımlı kalmıyor:

:::chart{caption="Kendi otomatik kontrollerimiz ne sıklıkla çalışıyor, dakika"}

| Kontrol                                         | Dakika |
| ----------------------------------------------- | ------ |
| Sentinel ad set ve kampanya metriklerini okuyor | 15     |
| Verdict motoru her kreatifi yeniden puanlıyor   | 360    |
:::
Sohbet, değişikliğin kapsamını gizliyor. "Kaybedenleri durdur" kulağa küçük geliyor;
plan kaç nesneye dokunacağını her seferinde göstermeli.

Bir de resmî sunucuda, Meta'nın kendi duyurusuna göre, her tool henüz her
hesapta yok.

## Senin yerinde olsam

1. Resmî Meta sunucusunu önce salt okunur bağlar, ekibin ne sorduğuna
   bakardım.
2. Paraya dokunan aksiyonları yazıya dökerdim. Hangi sunucu olursa olsun
   bunlar plan ve insan onayı ister.
3. Her gün ya da birden fazla platformda yayın açıyorsan, pipeline'ının
   üstüne kendi MCP katmanını kurardım: tek araç seti, senin kapıların, senin
   logun, senin geri alman. Bizde en çok karşılığını veren parça bu oldu.
4. Bütçe rakamlarını insanda tutardım. Agent uygulasın, seçmesin.
5. Her yazma işlemini bir kişinin adıyla loglardım. İlk "bunu kim yaptı?"
   sorusu sandığından erken geliyor.

Bütün bunların arkasındaki yayın pipeline'ı zindanda
[Cadapult](/tr/quests/cadapult) olarak duruyor:
:cmd[open catapult].
