---
key: finops-generative-ai-phantom-costs
slug: yapay-zeka-maliyet-kontrolu
title: "Yapay zeka maliyet kontrolü: bir video modelinin defterindeki hayalet satırları avlamak"
subtitle: "Her çağrıda maliyet bilgisi, her üretimden önce bir tahmin ve her faturayla satır satır eşleştirilen bir defter."
date: 2026-12-16
category: Mühendislik
tags: ["#COST", "#AI", "#VIDEO"]
read_time: 6 min
seo_title: "Yapay zeka maliyet kontrolü: hayalet maliyetler"
seo_description: "Yapay zeka maliyet kontrolü pratikte: çağrı başına maliyet kaydı, faturayla eşleşen defter ve hayalet maliyet kayıtları düzeltilen bir video modeli."
---

- Maliyeti her çağrıya, tedarikçinin request id'siyle birlikte yaz.
- Fiyatı üretim başlamadan göster.
- Faturayla toplamları değil satırları eşleştir. Kimsenin faturalamadığı satır hayalettir.

Yapay zeka maliyet kontrolü, yaptığın her üretken yapay zeka çağrısının ne kadar tuttuğunu, kimin yaptığını ve tedarikçinin faturasının seninle aynı fikirde olup olmadığını bilmek demek.

NativeMinds'ta üretken yapay zeka harcamasının FinOps tarafı bende. Marketing OS bütün gün görsel ve video reklam üretiyor.

Aşağıda kurduğumuz düzeni ve bu düzenin ortaya çıkardığı iki şeyi anlatıyorum: defterimizle fatura arasındaki bir fark ve defterde hiç faturalanmamış işler için maliyet kaydı biriktiren bir video modeli.

## FinOps nedir, yapay zeka faturası neden şaşırtır

[FinOps](https://www.finops.org/introduction/what-is-finops/) kısaca bulut ve teknoloji harcamasını mühendislik, finans ve iş tarafının birlikte takip ettiği pratik. [FinOps Foundation](https://www.finops.org/wg/finops-for-ai-overview/) yapay zeka için de aynısını öneriyor; değişen şey birimler.

Normal bir SaaS faturası sıkıcıdır: koltuk sayısı çarpı fiyat.

Üretken yapay zeka ise çıktı birimi başına faturalanıyor ve birim modelden modele değişiyor. [fal.ai'nin fiyat sayfasında](https://fal.ai/pricing) video modellerinin çoğu üretilen saniye başına, bazı görsel modelleri görsel başına, bazıları megapiksel başına, en az bir video modeli de bin token başına fiyatlanıyor.

Beş model kullanan bir pipeline beş ayrı hesap demek.

Bir de videonun nasıl üretildiği var. İşi gönderiyorsun, durumunu yokluyorsun (polling). Bazen hata alıp tekrar deniyorsun, bazen de asıl iş, tekrar denemenden bir dakika sonra bitiyor.

Bu anların her birinde bir maliyet satırı iki kez yazılabilir ya da tedarikçinin hiç ücret almadığı bir iş için yazılabilir.

[FinOps Foundation](https://www.finops.org/wg/finops-for-ai-overview/) metin modelleri için aynı şeyi söylüyor: kullanıcının yazdığı token'lar her zaman faturalanan token'lar değil. Videoda token yerine saniye ve deneme sayısı koy, cümle yine doğru.

Bu artık niş bir dert de değil. [State of FinOps 2026 anketine](https://www.linuxfoundation.org/press/state-of-finops-survey-ai-value-and-skills-top-priorities-as-finops-matures-across-technology-value-98-manage-ai-90-saas-64-licensing-48-data-center-1) katılan 1.192 kişinin %98'i yapay zeka harcamasını yönetiyor.

:::chart{caption="Yapay zeka harcamasını yöneten FinOps ekipleri, % (FinOps Foundation, 2026)"}
| Anket | Yapay zeka harcamasını yöneten |
|---|---|
| İki yıl önce | 31 |
| 2026 | 98 |
:::

## Çağrı başına maliyet kaydı: neyi yazmalı

Bizde her üretim çağrısı kendi maliyet bilgisini taşıyor. Maliyet çağrının kendisine ait, ay sonunda birinin derlediği bir tabloya değil.

Aşağıdaki tip temsilî, bizim şemamız değil: yarın sıfırdan başlasam olmadan yayına çıkmayacağım alanların listesi.

```ts
type CostRecord = {
  vendorRequestId: string; // eşleştirmenin anahtarı
  provider: string;
  model: string;
  unit: "second" | "image" | "megapixel" | "token";
  quantity: number;
  unitPrice: number; // çağrı anında bildiğin fiyat
  person: string;
  apiKey: string;
  account: string;
  runId: string;
  stepId: string;
  attempt: number;
  status: "submitted" | "succeeded" | "failed" | "cancelled";
};
```

Sondaki alanlar muhasebe ayrıntısı gibi duruyor. Eşleştirme günü lazım olan da onlar. Tedarikçinin request id'si yoksa kendi satırlarını fatura kalemleriyle eşleştiremezsin.

Deneme numarası yoksa bir retry ikinci bir reklam gibi görünür.

FinOps Foundation her API anahtarını tek bir ekibe, uygulamaya ve masraf merkezine [bağlamayı öneriyor](https://www.finops.org/wg/finops-for-ai-overview/). Ben bir adım daha ileri gidip mümkünse kişiye bağlardım.

Daha önce tasarım ekibi için yazdığım beş MCP sunucusunda kişi başına endpoint ve günlük bütçe limiti vardı. "Tasarım ekibi çok harcadı" cümlesiyle kimse bir şey yapamaz.

## Üretmeden önce tahmin et

Sistemde bir üretimi çalışmadan önce fiyatlayan bir araç var. Böyle bir aracın zeki olması gerekmiyor; hesap şu: süre ya da görsel sayısı, çarpı birim fiyat, çarpı varyant, çarpı dil. Önemli olan ne zaman çalıştığı: butona basılmadan önce.

Tahminin iki işi var. Butona basan kişi rakamı önceden görüyor. Bir de elinde bir referans oluyor.

Bir modelin gerçek maliyeti tahmininden sürekli uzaklaşıyorsa ya tedarikçi fiyatı değiştirmiştir ya da kayıtların yanlıştır. İkisini de fatura gününde değil, o hafta öğrenmek istersin.

## Defter: her saat yazılıyor, faturayla eşleşiyor

Harcama defteri her saat yazılıyor, o yüzden hızla büyüyor ve kimse elle okumuyor.

Sistemin kimse bakmazken çalışan tarafı olan [The Night Watch](/tr/quests/night-watch) içindeki zamanlanmış işlerden biri; :cmd[open night] bir gecenin oyuncak versiyonunu gösteriyor.

Defter tek başına bir şey kanıtlamıyor. Faydası, tedarikçi faturasıyla tedarikçi ve dönem bazında eşleştirildiğinde başlıyor:

1. Dönemin satırlarını model bazında topla.
2. Fatura kalemlerini yanına koy.
3. Tedarikçi request id veriyorsa satırları onun üzerinden eşleştir.
4. Her farkı adı olan bir kategoriye ayır: kredi, ay ortasında fiyat değişikliği, yuvarlama, tedarikçinin ücret almadığı başarısız iş.
5. Geriye kalan "açıklanamayan". O kategori sıfıra inmek zorunda.

Biz defterimizi her dönem faturalarla eşleştiriyoruz; benim gözüm hep o kategoride. Bu süreçte çıkan iki bulgu anlatmaya değer.

## Defterdeki fark ve hayalet kayıtlar

Bir ara defterimizle fatura arasında yuvarlamayla açıklanamayacak bir fark çıktı. Farkı bulduk, kapattık.

Daha ilginci tek bir video modeliydi: hayalet maliyet kayıtları, yani defterde arkasında faturalanmış bir üretim olmayan satırlar.

Kaydedilmiş ama hiç faturalanmamış maliyetler. Bulundu, düzeltildi.

Bunu bizdeki olayın otopsisine çevirmeyeceğim. Genel olarak bir video pipeline'ında hayalet satırlar çoğunlukla şu yollardan doğuyor:

- retry yeni bir satır yazıyor, asıl iş de bitip kendi satırını yazıyor
- polling döngüsü maliyeti bir kez değil, her "tamamlandı" kontrolünde yazıyor
- webhook ve poller aynı işi ikisi de bildiriyor
- tedarikçinin ücret almadığı başarısız bir üretim tam fiyatla kaydediliyor

Dördünün de çaresi aynı: faturalanan bir iş, bir satır. Anahtar tedarikçinin request id'si, yazma işlemi idempotent. Aynı id için ikinci bir yazma gelirse yeni satır eklemiyor, mevcut satırı güncelliyor.

:::play{kind=spot ask="Faturada A1, B7 ve C3 işleri var, her biri 0,60 $. Defterdeki hayalet satır hangisi?"}
- [ ] A1 · video, 6 sn · başarılı · 0,60 $

  A1 faturada var: faturalanan bir iş, bir satır.
- [ ] B7 · video, 6 sn · ikinci deneme · 0,60 $

  Tekrar deneme şüpheli duruyor ama tedarikçi B7'yi faturalamış. Satır doğru.
- [x] D4 · video, 6 sn · başarısız · 0,60 $

  Faturada D4 yok. İş başarısız oldu, kimse ücret almadı, defter yine de tam fiyat yazdı.
- [ ] C3 · video, 6 sn · başarılı · 0,60 $

  C3 faturada var: faturalanan bir iş, bir satır.
:::

Toplamdaki fark, sorunu gerçekte olduğundan küçük gösterebilir. Hayalet satırlar toplamı yukarı iter, kaydetmeyi unuttuğun çağrılar aşağı çeker, birbirini kısmen dengeler.

Toplamdaki küçük fark satırların doğru olduğunu kanıtlamaz. 3. adımdaki eşleştirmenin 1. adımdaki toplamdan daha önemli olması bu yüzden.

En çok videoda can yakıyor, çünkü bir video işi gönderimle indirme arasında defalarca elleniyor ve her dokunuş bir yazma fırsatı.

Video pipeline'ın varsa denetime oradan başla. Bizimkini [yapay zeka ile reklam videosu yazısında](/tr/research/yapay-zeka-ile-reklam-videosu-uretimi) anlattım.

## Bütçe limiti, ani artış alarmı ve kill-switch

Eşleştirme geriye bakıyor, geçen ay neyin ters gittiğini söylüyor. Bu ay için kendi kendine devreye giren limitler lazım.

Harcamayı kişi, anahtar ve hesap bazında sınırlıyoruz. Ani artış alarmları 5 ve 15 dakikada bir çalışıyor. Alarm gerçek çıkarsa diye bir de kill-switch var.

Tasarımcılar için yazdığım MCP sunucularının kendi günlük limitleri vardı; bugün her çalışanın Claude'u MCP üzerinden şirket araçlarına ulaşabiliyor.

Herkesin çağırabildiği bir aracın neden bütçeye ihtiyacı olduğunu [MCP nedir yazısında](/tr/research/mcp-nedir-model-context-protocol-rehberi) anlattım.

Bunların hepsini artık kendin yazmak zorunda değilsin. [Cloudflare AI Gateway, Haziran 2026'da harcama limitleri ekledi](https://blog.cloudflare.com/ai-gateway-spend-limits/): model, sağlayıcı, kullanıcı ya da ekip bazında dolar cinsinden bütçe.

O özelliğin yerini artık [Policies](https://developers.cloudflare.com/ai-gateway/features/policies/) alıyor; bu yazı yazılırken (Aralık 2026) beta aşamasında. Bir policy harcamayı saat, gün, hafta ya da ay bazında sınırlıyor, limit dolunca isteği reddediyor.

## İşe yaramayanlar ve sınırlar

- Tahmin bir tahmin. Video süresi değişiyor, fiyatlar da. Bir teklif değil, referans olarak gör.
- Faturalar aylık geliyor, yani bir hayalet kayıt eşleştirme yakalayana kadar haftalarca yaşayabiliyor. Saatlik defter ve alarmlar bu süreyi kısaltmak için var, aylık kontrolün yerine geçmek için değil.
- Elle yapılan işe göre tasarruf rakamları da tahmin: varsayılan bir saatlik ücrete dayanıyorlar ve yapmadığın iş için kimse sana fatura kesmiyor. FinOps beni, eşleştiremediğim her rakama karşı şüpheci biri yaptı, kendi rakamlarım dahil.

Hepsi [The Treasury](/tr/quests/treasury) sayfasında. :cmd[open treasury] faturayla eşleşene kadar defterden hayalet satırları sildiğin küçük bir oyun açıyor. Sitedeki en gösterişsiz görev bu, açıkçası.

## İlk gün için yapay zeka maliyet kontrolü listesi

Pazartesi sıfırdan kursam, bu sırayla:

1. Her çağrıya tedarikçi request id'si, kişi, anahtar, hesap, run, step ve deneme numarası ekle.
2. Üretimleri çalışmadan önce fiyatla, fiyatı butona basan kişiye göster.
3. Saatlik bir defter yaz. Yazmaları tedarikçi request id'si üzerinden idempotent yap.
4. Her faturayla aylık eşleştirme yap, "açıklanamayan"ı sıfıra indir. Sadece toplamları değil, satırları eşleştir.
5. Denetime video modelleriyle başla. Hayaletler polling ve retry'da ürüyor.
6. Kişilere, anahtarlara, hesaplara limit koy. Ani artış alarmını ve kill-switch'i ihtiyaç duymadan önce ekle.
7. Verini FinOps Foundation'ın açık faturalama formatı [FOCUS](https://focus.finops.org/) ile eşleştirilebilir tut. Bu yazı yazılırken 1.5 sürümünde yapay zeka model faturalaması için bir bölüm var ve bir gün yapay zeka maliyetlerini bulut maliyetlerinin yanında görmek isteyeceksin.

Test basit: geçen ayın faturasından rastgele bir kalem seç ve onu oluşturan kişiye ve run'a kadar izle. Yapamıyorsan 1. adımdan başla.
