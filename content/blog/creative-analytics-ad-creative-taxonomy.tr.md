---
key: creative-analytics-ad-creative-taxonomy
slug: reklam-kreatif-analizi-creative-dna
title: "Reklam kreatifi analizi: 565 etiketlik bir taksonomi ve ~74 bin kreatiften öğrendiklerimiz"
subtitle: "Altı süper katman, 14 katman, video başına ~0,07 dolara çalışan gece Gemini etiketleyicisi ve sonuçları korelasyon olarak okuma disiplini."
date: 2026-12-16
category: MarTech
tags: ["#ADS", "#CREATIVE", "#AI"]
read_time: 4 min
seo_title: "Reklam Kreatif Analizi: 565 Etiketlik Creative DNA"
seo_description: "Reklam kreatifi analizi, ~74 bin etiketli reklamdan: 565 etiketlik taksonomi, video başına ~0,07 $ AI etiketleme, ortalamanın ≈1,6–1,9 kat ROAS."
---

Reklam kreatifi analizi, her reklamı içinde ne olduğuna göre tarif etmek (açılış, format, görsel, mesaj, ses) ve performansı tek tek reklamlar yerine bu tarifler üzerinden karşılaştırmak demek. İyi yapılırsa hangi öğelerin tek başına, hangilerinin birlikte kazandığını gösteriyor. Biz her kreatifi 565 etiketlik bir taksonomiden 14 katmanda etiketliyoruz; şu ana kadar yaklaşık 74 bin kreatif.

"4817 numaralı reklam kazandı" bir gerçek. Gelecek hafta 4817 yorulup bir sonrakini yapman gerektiğinde de hiçbir işe yaramayan bir gerçek.

## Andromeda'dan sonra "hangi reklam kazandı" neden yetmiyor

[Andromeda](https://engineering.fb.com/2024/12/02/production-engineering/meta-andromeda-advantage-automation-next-gen-personalized-ads-retrieval-engine/), Meta'nın reklam önerisinde retrieval için kullandığı makine öğrenmesi sistemi; Meta duyururken %6 recall artışı ve seçili segmentlerde %8 reklam kalitesi artışı raporlamıştı. Pratikte, [AdExchanger'daki bir yazının](https://www.adexchanger.com/data-driven-thinking/what-metas-andromeda-update-actually-changes-and-what-it-doesnt/) dediği gibi, kreatifler artık çok hızlı yakalanıp tüketiliyor; konsept düzeyinde çeşitlilik yoksa varyantlar performansı gerçekten değiştirmeyen küçük oynamalara dönüşüyor.

Gerçekten birbirinden farklı kreatiflere ihtiyacın var, hangi farkın işe yaradığını bilmeye de. NativeMinds'ta aylık kreatif üretimi ~1.000'den 8.200'e çıktı (Kasım 2026, 12 aylık medyana karşı, birebir kıyas değil). Bu hacimde geçen ayın kazananlarında ne olduğunu kimse hatırlamıyor. Kütüphanede 73.874 kreatif var. Birinin bunları okuması lazım ve bu iş bir insana bırakılamaz.

## Taksonomiyi tasarlamak: 6 süper katman, 14 katman, 565 etiket

Yapı üç seviyeli: 6 süper katman 14 katmanı grupluyor, katmanlar da 565 etiketlik bir taksonomiden besleniyor. Mesela açılış (hook) katmanı "bu reklam nasıl açılıyor?" sorusunu cevaplıyor; etiketler de izin verilen cevaplar.

Tam listeyi paylaşmayacağım ama şeklini kopyalamak kolay. Herkese açık bir referans noktası [Segwise'ın kreatif etiket taksonomisi](https://segwise.ai/blog/creative-tag-taxonomy): etiketleri dokuz kategoride topluyor (hook, format ve yapı, CTA, görsel stil, ses, mesaj ve açı, teklif, marka, sonuç ve isimlendirme). Sıfırdan başlıyorsan buna benzer bir şeyle başlayıp büyüt.

Katman soru, etiket cevap. Bir katmanı, reklamı izleyen birinin cevaplayabileceği bir soru olarak yazamıyorsan o henüz katman değil.

Sözlük kapalı olsun. Bir etiket ya taksonomide var ya yok; serbest metinli "vibe" alanları analitiğin mezarlığı.

Saymadan önce grupla. 565 etiketi kimse tek grafikte okuyamaz; süper katmanlar sayesinde insan önce altı şeye bakıp sonra derine iniyor.

Nadir etiketler de işe yarıyor. On iki kreatifte geçen bir etiket istatistiksel olarak hiçbir şey kanıtlamaz, ama kreatif ekibine o fikrin neredeyse hiç denenmediğini söyler.

## Gemini ile video etiketleme: video başına ~0,07 dolar

Her gece bir Gemini etiketleyici çalışıp yeni kreatifleri etiketliyor. Maliyeti video başına ~0,07 dolar.

Pahalı girdi video. Yine de neden ucuza geldiğini Gemini'nin [video anlama dokümanı](https://aistudio.google.com/docs/video-understanding) açıklıyor: model varsayılan olarak saniyede 1 kare örnekliyor ve bir saniyelik video, ses dahil, varsayılan çözünürlükte yaklaşık 300 token (düşük çözünürlükte yaklaşık 100) tutuyor. Reklamlar kısa. 20 saniyelik bir reklam küçük bir istek.

Çıktıyı kullanılabilir tutan desen, taksonomiyi enum olarak veren structured output: model sadece var olan etiketleri seçebiliyor. Tek bir katman için temsilî bir şema (production şemamız değil):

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

## ~74 bin kreatifte etiketleri tutarlı tutmak

Asıl iş tutarlılık. Bugünkü rakamlar: ~74 bin kreatif, 94 binden fazla analiz. Taksonomiler değişiyor ve değiştiğinde aynı adı taşıyan eski ve yeni etiket aynı şeyi anlatmaz olabiliyor.

Bu boyutta her etiket setinden beklediğim kurallar:

1. Taksonomiyi versiyonla, versiyonu her analize yaz. Yoksa bir grafik aynı etiketin iki tanımını sessizce karıştırır.
2. Yeniden etiketlemeyi bilerek yap. Bir katman değişince ya eski kütüphaneyi yeniden çalıştır ya da sadece versiyon içinde karşılaştır. İkisi de olur; sessizce karıştırmak olmaz.
3. Etiket bazında kontrol et. Aynı etiketi taşıyan yirmi kreatifi çekip arka arkaya izle; yanlış etiket, tek tek bakmaktan çok daha hızlı göze batıyor.
4. Her gece çalışsın ve sıkıcı olsun. Büyük bir proje için bir kere çalışan etiketleyici bayatlıyor.

## Etiketlerden hükümlere: ortalamanın ≈1,6–1,9 katı LTV4 ROAS

Etiketler resmin yarısı. Diğer yarısı her kreatif hakkında bir hüküm; bizim verdict motorumuz her kreatifi 6 saatte bir yeniden puanlıyor (ayrıntısı [pazarlamada yapay zeka ajanları](/tr/research/pazarlamada-yapay-zeka-ajanlari) yazısında).

İkisini birleştirince hangi etiket kombinasyonlarının iyi performans gösterdiğini sorabiliyorsun. En iyi DNA kombinasyonları ortalama LTV4 ROAS'ın ≈1,6–1,9 katında.

:::chart{caption="Ortalamaya göre LTV4 ROAS (ortalama = 1,0)"}
| Kreatifler | Göreli ROAS |
|---|---|
| Ortalama | 1.0 |
| En iyi DNA kombinasyonları, alt uç | 1.6 |
| En iyi DNA kombinasyonları, üst uç | 1.9 |
:::

Kombinasyonlara tek etiketlerden daha çok güveniyorum. Karışık ürünler ve yerleşimler üzerinden ölçülen tek etiketin etkisi silinebiliyor; kazananlarda hep birlikte görünen iki üç etiket ise kreatif ekibine üzerinde çalışılacak bir şey veriyor.

Portfolyo sayfası [Creative DNA](/tr/quests/creative-dna). :cmd[open dna] yazarsan kodla çizilmiş bir reklamı etiketleyen oyuncak bir tarayıcı ve 565 etiketin her biri için küçük bir kare çıkıyor.

## Soru ile açılan reklamlar ve bunun neden sadece bir korelasyon olduğu

Tek katmanlı bir bulgu: soru ile açılan reklamlar (question hook) kazanma oranında ~15 puan geride.

Uyarı da bulgunun parçası: bu bir korelasyon, ürünler karışık ve sadece hükmü olan kreatifler sayılıyor.

Korelasyon, çünkü soru açılışları zaten zor geçen ürünlerde ya da dönemlerde toplanmış olabilir. Ürünler karışık, çünkü bir uygulamada tutan soru ötekinde tutmayabilir ve ortalama bunu gizler. Sadece hükmü olan kreatifler, çünkü yargılanacak kadar harcama almamış reklamlar örneklemde yok; bu da bir seçilim etkisi.

Benim buradan çıkardığım: soru açılışlarından daha fazla üretmeden önce onları düzgün bir testle denemek lazım. Reklam kreatifi analizi hipotez üretiyor, karara çeviren test.

## DNA'yı brief'lere geri beslemek

Etiketler bir sonraki brief'e döndüğünde kendini ödüyor. "Bu ürün için demo açılışı mevcut statement açılışımıza karşı test et, ikisi de 9:16" gibi bir brief'ten (temsilî bir örnek) bir şey öğrenebilirsin, çünkü iki kreatif arasındaki fark tam da ölçtüğün şey.

Bizim sistemde parçalar yan yana duruyor. Brief'ler [video pipeline'ında](/tr/research/yapay-zeka-ile-reklam-videosu-uretimi) kreatife dönüşüyor, kreatifler [insan onaylı reklam otomasyonu](/tr/research/insan-onayli-reklam-otomasyonu) ile yayına çıkıyor, verdict motoru onları puanlıyor, gece çalışan etiketleyici de üretileni okuyor. Rakip reklamları da [The Scrying Pool](/tr/quests/scrying-pool) içinde benzer bir okumadan geçiyor; :cmd[open scrying] oyuncak versiyonunu gösteriyor.

## Bu çeyrekte bir tane kuracaksan

Tek bir prompt yazmadan önce on katmanı soru olarak yaz ve her birine kapalı bir cevap listesi ver. Birkaç yüz kreatifi katı bir şemayla etiketlet, her etiketten yirmi tanesini izle, taksonomiyi düzelt, versiyonu artır. Performansla ancak bundan sonra birleştir ve her bulguyu uyarısıyla aynı cümlede paylaş. Etiketleyici ucuz. Kendini kandırmak pahalı.
