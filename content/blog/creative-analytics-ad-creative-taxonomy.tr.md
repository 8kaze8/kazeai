---
key: creative-analytics-ad-creative-taxonomy
slug: reklam-kreatif-analizi-creative-dna
title: "Reklam kreatifi analizi: 565 etiketlik bir taksonomi ve her reklamı etiketlemekten öğrendiklerimiz"
subtitle: "Altı süper katman, 14 katman, video başına çok az maliyetle çalışan gece Gemini etiketleyicisi ve sonuçları korelasyon olarak okuma disiplini."
date: 2026-12-16
category: MarTech
tags: ["#ADS", "#CREATIVE", "#AI"]
read_time: 4 min
seo_title: "Reklam kreatif analizi: 565 etiketlik Creative DNA"
seo_description: "On binlerce etiketli reklamdan reklam kreatifi analizi: 565 etiketlik taksonomi, Gemini ile gece AI etiketleme, kazanan kombinasyonlar ve uyarıları."
---

- Reklamın içindekileri etiketle, sonra etiketleri karşılaştır.
- Etiket listesi kapalı olsun, versiyonu da yazılsın.
- Kazanan etiket bir ipucu. Tek şeyi değiştirerek test et.

Reklam kreatifi analizi, her reklamı içinde ne olduğuna göre tarif etmek (açılış, format, görsel, mesaj, ses) ve performansı tek tek reklamlar yerine bu tarifler üzerinden karşılaştırmak demek.

İyi yapılırsa hangi öğelerin tek başına, hangilerinin birlikte kazandığını gösteriyor. Biz her kreatifi 565 etiketlik bir taksonomiden 14 katmanda etiketliyoruz; kütüphane on binlerce kreatife ulaştı.

"4817 numaralı reklam kazandı" doğru bir bilgi. Ama gelecek hafta 4817 yorulup bir sonrakini yapman gerektiğinde hiçbir işe yaramıyor.

## Andromeda'dan sonra "hangi reklam kazandı" neden yetmiyor

[Andromeda](https://engineering.fb.com/2024/12/02/production-engineering/meta-andromeda-advantage-automation-next-gen-personalized-ads-retrieval-engine/), Meta'nın reklam önerisinde retrieval için kullandığı makine öğrenmesi sistemi; Meta duyururken %6 recall artışı ve seçili segmentlerde %8 reklam kalitesi artışı raporlamıştı.

Pratikte, [AdExchanger'daki bir yazının](https://www.adexchanger.com/data-driven-thinking/what-metas-andromeda-update-actually-changes-and-what-it-doesnt/) dediği gibi, kreatifler artık çok hızlı yakalanıp tüketiliyor; konsept düzeyinde çeşitlilik yoksa varyantlar performansı gerçekten değiştirmeyen küçük oynamalara dönüşüyor.

Gerçekten birbirinden farklı kreatiflere ihtiyacın var, hangi farkın işe yaradığını bilmeye de. NativeMinds'ta aylık kreatif üretimi bir yılda birkaç katına çıktı, ayda binlerce kreatife ulaştı.

Bu hacimde geçen ayın kazananlarında ne olduğunu kimse hatırlamıyor, kütüphane de arkada büyümeye devam ediyor. Birinin hepsini okuması gerek, ama o bir insan olamaz.

## Taksonomiyi tasarlamak: 6 süper katman, 14 katman, 565 etiket

Yapı üç seviyeli: 6 süper katman 14 katmanı grupluyor, katmanlar da 565 etiketlik bir taksonomiden besleniyor.

Mesela açılış (hook) katmanı "bu reklam nasıl açılıyor?" sorusunu cevaplıyor; etiketler de izin verilen cevaplar.

Tam listeyi paylaşmayacağım ama yapısını kopyalamak kolay.

Herkese açık bir referans noktası [Segwise'ın kreatif etiket taksonomisi](https://segwise.ai/blog/creative-tag-taxonomy): etiketleri dokuz kategoride topluyor (hook, format ve yapı, CTA, görsel stil, ses, mesaj ve açı, teklif, marka, sonuç ve isimlendirme).

Sıfırdan başlıyorsan buna benzer bir şeyle başlayıp büyüt.

Katman soru, etiket cevap. Bir katmanı, reklamı izleyen birinin cevaplayabileceği bir soru olarak yazamıyorsan o henüz katman değil.

Sözlük kapalı olsun. Bir etiket ya taksonomide var ya yok; serbest metinli "vibe" alanları analitiğin mezarlığı.

Saymadan önce grupla. 565 etiketi kimse tek grafikte okuyamaz; süper katmanlar sayesinde insan önce altı şeye bakıp sonra derine iniyor.

Nadir etiketler de işe yarıyor. On iki kreatifte geçen bir etiket istatistiksel olarak hiçbir şey kanıtlamaz, ama kreatif ekibine o fikrin neredeyse hiç denenmediğini söyler.

## Gemini ile her gece video etiketleme

Her gece bir Gemini etiketleyici çalışıp yeni kreatifleri etiketliyor. Her çağrı kendi maliyetini taşıyor ve video başına bu maliyet o kadar küçük ki her şeyi etiketletmeye kimse itiraz etmiyor.

Pahalı girdi video.

Yine de neden ucuza geldiğini Gemini'nin [video anlama dokümanı](https://aistudio.google.com/docs/video-understanding) açıklıyor: kısa kliplerde saniyede 1 kare örnekleniyor ve bir saniyelik video, ses dahil, varsayılan düşük çözünürlükte yaklaşık 100 token (yüksek çözünürlükte yaklaşık 300) tutuyor.

Reklamlar kısa. 20 saniyelik bir reklam küçük bir istek:

:::chart{caption="20 saniyelik bir reklamın token tutarı, Gemini video dokümanına göre"}
| Çözünürlük | Token |
|---|---|
| Varsayılan, düşük (saniyede yaklaşık 100) | 2000 |
| Yüksek (saniyede yaklaşık 300) | 6000 |
:::

Çıktıyı kullanılabilir tutan desen, [taksonomiyi enum olarak veren structured output](https://aistudio.google.com/docs/structured-output). Enum, izin verilen metinlerin sabit listesi; model var olan etiketlerden seçiyor.

Tek bir katman için temsilî bir şema (production şemamız değil):

```json
{
  "type": "object",
  "properties": {
    "hook_type": {
      "type": "string",
      "enum": ["question", "statement", "demo", "testimonial", "other"]
    },
    "evidence": { "type": "string" }
  },
  "required": ["hook_type", "evidence"]
}
```

`evidence` alanı insanlar için. Biri bir etikete itiraz ettiğinde "model öyle dedi" tartışmayı bitirmiyor; "ilk karede 'Gece 2'de hâlâ okuyor musun?' yazıyor" bitiriyor. :alba[Bazılarımız gece 2'de başka sebeplerle uyanık]{coat=tabby say="Ben gece 2'de hep uyanığım."} tabii.

## On binlerce kreatifte etiketleri tutarlı tutmak

Asıl iş tutarlılık. On binlerce kreatif, kreatiften daha fazla analiz demek, çünkü bazı şeyler yeniden okunuyor.

Taksonomiler değişiyor ve değiştiğinde aynı adı taşıyan eski ve yeni etiket artık aynı şeyi anlatmayabiliyor.

Bu ölçekte her etiket setinden beklediğim kurallar:

1. Taksonomiyi versiyonla, versiyonu her analize yaz. Yoksa bir grafik aynı etiketin iki tanımını sessizce karıştırır.
2. Yeniden etiketlemeyi bilerek yap. Bir katman değişince ya eski kütüphaneyi yeniden çalıştır ya da sadece versiyon içinde karşılaştır. İkisi de olur; sessizce karıştırmak olmaz.
3. Etiket bazında kontrol et. Aynı etiketi taşıyan yirmi kreatifi çekip arka arkaya izle; yanlış etiket, tek tek bakmaktan çok daha hızlı göze batıyor.
4. Her gece çalışsın ve sıkıcı olsun. Büyük bir proje için bir kere çalıştırılan etiketleyici bayatlıyor.

## Etiketlerden hükümlere: hangi kombinasyonlar kazanıyor

Etiketler resmin yarısı. Diğer yarısı her kreatif hakkında bir hüküm; bizim verdict motorumuz her kreatifi 6 saatte bir yeniden puanlıyor (ayrıntısı [pazarlamada yapay zeka ajanları](/tr/research/pazarlamada-yapay-zeka-ajanlari) yazısında).

İkisini birleştirince hangi etiket kombinasyonlarının iyi performans gösterdiğini sorabiliyorsun.

Hangi katmanların ve kombinasyonların LTV4 ROAS'ta ortalamaya karşı kazandığını ölçüyoruz; en iyi DNA kombinasyonları ortalamayı açık ara geçiyor. Kreatif ekibi planını o farkın üzerine kuruyor.

Kombinasyonlara tek etiketlerden daha çok güveniyorum.

Karışık ürünler ve yerleşimler üzerinden ölçülen tek etiketin etkisi silinebiliyor; kazananlarda hep birlikte görünen iki üç etiket ise kreatif ekibine üzerinde çalışılacak bir şey veriyor.

Portfolyo sayfası [Creative DNA](/tr/quests/creative-dna). :cmd[open dna] yazarsan kodla çizilmiş bir reklamı etiketleyen oyuncak bir tarayıcı ve 565 etiketin her biri için küçük bir kare çıkıyor.

## Tek katmanlı bir bulguyu korelasyon olarak okumak

Tek katmanlı bulgular en cazip olanlar. Diyelim ki veri, bir açılış (hook) tipinin kazanma oranında diğerlerinin gerisinde kaldığını gösteriyor. Ben bunu şöyle okurum; temsilî bir örnek olarak.

Uyarı da bulgunun parçası: bu bir korelasyon, ürünler karışık ve sadece hükmü olan kreatifler sayılıyor.

Korelasyon, çünkü o açılış tipi zaten zor geçen ürünlerde ya da dönemlerde toplanmış olabilir. Ürünler karışık, çünkü bir uygulamada tutan açılış ötekinde tutmayabilir ve ortalama bunu gizler.

Sadece hükmü olan kreatifler, çünkü yargılanacak kadar harcama almamış reklamlar örneklemde yok; bu da bir seçilim etkisi.

Böyle bir bulgudan benim çıkardığım: o açılıştan daha fazla üretmeden önce onu düzgün bir testle denemek lazım. Reklam kreatifi analizi hipotez üretiyor, karara çeviren ise test.

## DNA'yı brief'lere geri beslemek

Etiketler bir sonraki brief'e döndüğünde kendini ödüyor.

"Bu ürün için demo açılışı mevcut statement açılışımıza karşı test et, ikisi de 9:16" gibi bir brief'ten (temsilî bir örnek) bir şey öğrenebilirsin, çünkü iki kreatif arasındaki fark tam da ölçtüğün şey.

:::play{kind=spot ask="Demo açılışı statement açılışını geçiyor mu? Bunu gösterebilecek reklam çiftini seç."}
- [ ] İndirimli demo açılışı · indirimsiz statement açılışı

  İki şey değişti. Demo reklamı kazanırsa sebep indirim olabilir.
- [ ] 9:16 demo açılışı · 1:1 statement açılışı

  Format da değişti, farkı hangisinin yarattığını söyleyemezsin.
- [x] Demo açılışı · statement açılışı, ürün, teklif ve format aynı

  Sadece açılış farklı, yani aradaki fark açılışı işaret ediyor.
- [ ] Tarif uygulaması için demo açılışı · koşu uygulaması için statement açılışı

  Ürünler farklı. Biri zaten daha kolay satılıyor olabilir.
:::

Bizim sistemde parçalar yan yana duruyor.

Brief'ler [video pipeline'ında](/tr/research/yapay-zeka-ile-reklam-videosu-uretimi) kreatife dönüşüyor, kreatifler [insan onaylı reklam otomasyonu](/tr/research/insan-onayli-reklam-otomasyonu) ile yayına çıkıyor, verdict motoru onları puanlıyor, gece çalışan etiketleyici de üretileni okuyor.

Rakip reklamları da [The Scrying Pool](/tr/quests/scrying-pool) içinde benzer bir okumadan geçiyor; :cmd[open scrying] oyuncak versiyonunu gösteriyor.

## Bu çeyrekte bir tane kuracaksan

Tek bir prompt yazmadan önce on katmanı soru olarak yaz ve her birine kapalı bir cevap listesi ver.

Birkaç yüz kreatifi katı bir şemayla etiketlet, her etiketten yirmi tanesini izle, taksonomiyi düzelt, versiyonu artır.

Performansla ancak bundan sonra birleştir ve her bulguyu uyarısıyla aynı cümlede paylaş. Etiketleyici ucuz. Kendini kandırmak pahalı.
