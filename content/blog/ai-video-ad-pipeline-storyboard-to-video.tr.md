---
key: ai-video-ad-pipeline-storyboard-to-video
slug: yapay-zeka-ile-reklam-videosu-uretimi
title: "Storyboard'dan videoya: yapay zeka ile reklam videosu pipeline'ı nasıl kurulur"
subtitle: "Şablon mu üretken video mu, klipten önce kareler ve demoda kimsenin göstermediği polling döngüsü. Production'ın öğrettikleriyle."
date: 2026-12-16
category: Kreatif Teknoloji
tags: ["#VIDEO", "#N8N", "#ADS", "#CREATIVE"]
read_time: 6 min
seo_title: "Yapay zeka ile reklam videosu üretimi, adım adım"
seo_description: "Yapay zeka ile reklam videosu üretimi uçtan uca: LLM storyboard, ilk/son kare, fal.ai'da Kling ve Seedance, polling döngüsü ve FFmpeg ile birleştirme."
---

- Önce ucuz kareleri onaylat, pahalı videoyu sonra üret.
- Her üretim, state'i kaydedilen asenkron bir iş.
- Kanıtlanmış formata şablon, yeni fikre üretken video.

Yapay zeka ile reklam videosu üretmenin dört aşaması var: bir LLM sahneleri planlıyor, bir görsel modeli anahtar kareleri çiziyor, bir image-to-video modeli her sahneyi klibe çeviriyor, FFmpeg de hepsini birleştirip bitiriyor.

Mühendisliğin çoğu beklemekle geçiyor. Üretim işleri asenkron; asıl iş polling, state ve retry.

NativeMinds'ta storyboard'lu bir video brief'ten bitmiş reklama bir saatin altında çıkıyor, statik bir reklam ise dakikalar içinde.

Ürettiklerimizin çoğu hâlâ görsel; video daha küçük, daha yavaş ve daha pahalı kısım, mühendislik kararlarının en çok kendini gösterdiği yer de orası.

Aşağıda video tarafının nasıl kurulduğunu ve bugün baştan başlasam neleri farklı yapacağımı anlatıyorum.

## Ölçekte reklam videosu yapmanın iki yolu: şablon ya da üretken

İki tür video pipeline'ı var, bence ikisi de lazım.

Şablon pipeline'ı önceden tasarlanmış bir videoyu yeni metin, görüntü ve sesle dolduruyor. Çıktı markaya uygun, her ek versiyon ucuz. Bir de şablon gibi görünüyor.

Üretken pipeline bir prompt'tan ya da bir kareden yeni görüntü üretiyor. Her çıktı farklı. Yeni konsept test ederken istediğin şey bu, istemediğin anda aldığın şey de bu.

Her üretim küçük bir :cmd[roll d20]. Bazen doğal 20 geliyor, bazen reklamdaki kedinin beş bacağı oluyor.

İkisini de kurdum. Önce şablon olanı, n8n üzerinde.

## Şablon matrisi: 54 şablon, 33 ses, 11 dil

n8n'deki reklam videosu matrisi ürün × dil × konsept × ses kombinasyonlarını 54 Creatomate şablonu, 33 ElevenLabs sesi ve 11 dil üzerinde çaprazlıyordu. Her dil için scripti Claude uyarlıyordu.

[Creatomate API'si](https://creatomate.com/docs/fundamentals/getting-started/api-automation) bir şablonu ve değişiklik setini tek istekte render edilmiş videoya çeviriyor.

Matris için biçilmiş kaftan: workflow kombinasyonları çıkarıyor, her hücre için bir render isteği atıyor, dosyaları topluyor.

Hangi şablonların kazandığını ölçtük, en iyisi diğerlerini açık ara geçti. Üretken video elindeyken bile şablon hattını tutmanın sebebi bu.

Bir formatın çalıştığını bildiğinde ondan yüz tane sürpriz değil, yüz tane ucuz ve öngörülebilir versiyon istiyorsun.

O matriste dil, eksenlerden sadece biriydi. Kaynak bitmiş bir MP4 olunca nelerin değiştiğini [reklam yerelleştirme yazısında](/tr/research/yapay-zeka-ile-reklam-yerellestirme) anlattım.

Matrisin bir de prompt'tan videoya giden bir kolu vardı: sahneleri Claude planlıyor, Kling ilk ve son kareden canlandırıyor, klipleri FFmpeg birleştiriyordu.

O kol üretken pipeline'ın küçük bir hali. Yazının geri kalanı onun yapısını izliyor.

## LLM ile storyboard çıkarmak

Storyboard, sonrasındaki her şeyin sözleşmesi. Modelden yapılandırılmış çıktı iste: her sahne için, sonraki aşamaların ihtiyaç duyduğu her şeyi içeren bir obje. Örnek temsilî, gerçek bir brief'ten değil:

```json
{
  "scene": 2,
  "duration_s": 5,
  "first_frame": "close-up, phone on a bed, book summary on screen",
  "last_frame": "same phone, hand picks it up, morning light",
  "motion": "slow push-in, hand enters from the right",
  "voiceover": "Fifteen minutes. One book."
}
```

Sonradan para kurtaran birkaç kural:

- Model her sahnenin ilk ve son karesini ayrı prompt olarak yazsın. Böylece sadece görüntüyü değil, ikisi arasındaki hareketi de düşünüyor.
- Hiçbir şey üretilmeden önce sürelerin toplamının hedef uzunluğu tuttuğunu kontrol et, tutmuyorsa planı reddet.
- Seslendirme satırı kendi sahnesinin içinde dursun ki süresi sahnenin süresiyle karşılaştırılabilsin.

## Önce kareler: Kling ve Seedance ile ilk/son kare kontrolü

Videodan önce durağan kareleri üret. Bir kare ucuz, bakması hızlı, bir insan saniyeler içinde onaylayabiliyor. Pahalı olan video. O yüzden video ancak birinin evet dediği karelerden başlamalı.

İkisini de production'da kullandım, ikisi de bunu yapabiliyor. fal'ın kendi [Seedance 2.0 vs Kling 3.0 karşılaştırması](https://fal.ai/learn/tools/seedance-2-0-vs-kling-3-0) Kling 3.0 Pro için başlangıç ve bitiş görseli desteğini ve 1080p çıktıyı listeliyor.

Seedance 2.0'ın [image-to-video sayfasında](https://fal.ai/models/bytedance/seedance-2.0/image-to-video) başlangıç karesi (`image_url`) zorunlu, bitiş karesi (`end_image_url`) isteğe bağlı.

O sayfa artık 1080p de sunuyor; Nisan 2026 tarihli karşılaştırmada hâlâ 720p yazıyor. Bu yazıyı yazdığım tarihte (Aralık 2026) fal'da saniye başına ucuz olan [Kling 3.0 Pro](https://fal.ai/models/fal-ai/kling-video/v3/pro/image-to-video). Fiyatlar oynuyor, bütçe yapmadan önce bak.

İzmir'deki workshop'ta zincir şuydu: kareler GPT Image ile, video Seedance ile. İlk ve son kare numarası model seçiminden daha önemli. Sadece ilk kareyi verirsen sahnenin nerede biteceğine model karar veriyor.

İkisini de verirsen sen karar veriyorsun, art arda gelen sahneler bir kareyi paylaşabiliyor, kesmeler de oturuyor.

:::play{kind=order ask="Adımlara sırayla dokun: kareleri bir insan onaylamadan hiçbir video üretilmesin."}
1. Storyboard'u sahne sahne yaz

   Sonraki her adım buradan okuyor: kareler, hareket, seslendirme, süreler.
2. Sürelerin toplamını kontrol et

   Henüz hiçbir şey üretilmemişken yanlış planı reddetmek bedava.
3. İlk ve son kareleri üret

   Durağan kare ucuz, hata burada ortaya çıksın.
4. Kareleri bir insan onaylasın

   Hayır demenin ucuz olduğu son yer burası.
5. Karelerden klipleri üret

   Pahalı adım ancak birinin evet dediği karelerden başlıyor.
6. Klipleri FFmpeg ile birleştir

   Birleştirme bütün klipleri istiyor, o yüzden tüm sahneleri bekliyor.
:::

## Asenkron üretimi doğru yapmak: polling döngüleri ve state machine'ler

Tutorial'ların çoğunun atladığı kısım bu. Video isteği sana video döndürmüyor. fal'da kuyruğa bir istek atıyorsun, karşılığında bir request id alıyorsun.

[Kuyruk dokümantasyonu](https://fal.ai/docs/documentation/model-apis/inference/queue) üç durum tanımlıyor (`IN_QUEUE`, `IN_PROGRESS`, `COMPLETED`); bunun yanında poll edeceğin bir status endpoint'i ve iş bitince çağıracağın bir result endpoint'i var. `COMPLETED` başarısız işleri de kapsıyor, onlarda bir `error` alanı oluyor.

En sade haliyle bir polling döngüsü (temsilî, production kodumuz değil):

```ts
async function waitFor(app: string, id: string): Promise<unknown> {
  const base = `https://queue.fal.run/${app}/requests/${id}`;
  const headers = { Authorization: `Key ${process.env.FAL_KEY}` };
  for (let i = 0; i < 120; i++) {
    const res = await fetch(`${base}/status`, { headers });
    const { status, error } = await res.json();
    if (status === "COMPLETED") {
      if (error) throw new Error(error);
      return (await fetch(base, { headers })).json();
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error(`timed out waiting for ${id}`);
}
```

Workshop için bu döngü yeterli. Production'da değil, çünkü bir videonun birçok sahnesi var ve her sahne birkaç işten geçiyor. O yüzden her sahneye küçük bir state machine veriyorum:

`planned → frames_ready → frames_approved → clip_submitted → clip_ready → merged`

ve her adımdan `failed`'a gidilebiliyor. Her geçişten sonra state'i ve request id'yi kaydet.

Bir şey yarıda kırıldığında (altı sahne ve iki modelle bir şey mutlaka kırılacak) birinci sahne için tekrar para ödemek yerine son sağlam state'ten devam ediyorsun.

fal'ın dokümantasyonunda kodda da karşılığı olması gereken iki detay daha var.

Webhook polling'in yerine geçebiliyor, ama [webhook dokümantasyonu](https://fal.ai/docs/documentation/model-apis/inference/webhooks) aynı teslimatın tekrar gelebileceğini söylüyor, yani request id üzerinden tekilleştir.

Kuyruk dokümantasyonuna göre çalışan bir isteği iptal etmek de sadece bir sinyal gönderiyor: iş yine de tamamlanabilir. Maliyet kayıtların öldü sandığın işleri de saymalı.

Kayıtlarla gerçeğin birbirinden kopması [yapay zeka maliyet kontrolü yazısının](/tr/research/yapay-zeka-maliyet-kontrolu) konusu.

Polling döngüleri çoğalınca kendi retry kodumu büyütmek yerine işi durable bir workflow motoruna bırakırım. O geçişi [durable workflow yazısında](/tr/research/yapay-zeka-pipeline-durable-workflow) anlattım.

## FFmpeg ile birleştirme ve son dokunuşlar

Bütün kliplerin codec'i, çözünürlüğü ve frame rate'i aynıysa [concat demuxer](https://ffmpeg.org/ffmpeg-formats.html#concat-1) onları yeniden encode etmeden birleştiriyor:

```bash
printf "file '%s'\n" scene_*.mp4 > list.txt
ffmpeg -f concat -safe 0 -i list.txt -c copy merged.mp4
```

[FFmpeg dokümantasyonu](https://ffmpeg.org/ffmpeg.html) `-c copy`'yi decode ve encode olmadan yapılan stream copy olarak tanımlıyor. Hızlı ve kayıpsız olması bundan.

Klipler farklı modellerden geliyorsa çoğu zaman uyuşmuyor, o zaman sabit boyut ve frame rate ile bir kez yeniden encode etmen gerekiyor. Birleştirmeden sonra seslendirme, müzik, altyazı ve kapanış kartı geliyor.

Bunlar sahne sayısı ne olursa olsun aynı, o yüzden kendi adımlarında dursunlar.

## Bir saatin altı: süre nereye gidiyor

Elimde adım adım bir döküm yok. Söyleyebileceğim şu: video akışında statik reklamdan çok daha fazla adım var ve bunların epeyi bekleme: üretim kuyruğu, kötü bir klipten sonraki retry, kareye bakacak insan.

Daha hızlı bir model tek bir beklemeyi kısaltır. State'ten devam etmek ve onaylanmış bir sahneyi asla yeniden üretmemek geri kalanını kısaltır.

Şablon tarafı başka türlü büyüyor. Boyutu eksenlerinin çarpımı; her yeni eksen, tek bir yeni render ayarı eklemeden workflow'un üretebileceği işi katlıyor:

:::chart{caption="n8n reklam videosu matrisi, eksen başına yapı taşı (adet)"}
| Eksen | Adet |
|---|---|
| Creatomate şablonu | 54 |
| ElevenLabs sesi | 33 |
| Dil | 11 |
:::

Matrisin bir tavana ihtiyacı olmasının sebebi de bu. Kimse her hücrenin render edilmesini istemiyor; workflow sadece birinin test etmek istediği kombinasyonları üretmeli.

## Workshop kiti ve yavaşlaman gereken yerler

Mayıs 2026'da İzmir'deki ilk resmi n8n topluluk workshop'unu yaptım: "Storyboard to Video". GPT Image ile kareler, Seedance ile video, n8n'de polling döngüleri ve state machine'ler.

Workshop kitini sonra yayımladım. Ekimde de İzmir'deki n8n × fal Meetup'ta "AI ile Sosyal Medya İçerik Üretimi" konuşmasını canlı demoyla yaptım, 134 kişi kayıt olmuştu.

Kitten yola çıkarsan iki yerde dikkatli ol. Birincisi polling döngüsü: ona bir tavan ve timeout koy, yoksa takılan tek bir iş bütün workflow'u açık tutar.

İkincisi state. Her adımdan sonra yaz, n8n'de bile, demo için bile. Bunu nerede kuracağına hâlâ karar vermediysen [n8n, Zapier ve Make karşılaştırması](/tr/research/n8n-zapier-make-karsilastirma) o soruyu ele alıyor.

## Bugün sıfırdan bir reklam videosu pipeline'ı kursam

- Zaten kazanan formatlar için bir şablon hattı, yeni konseptler için bir üretken hat tutarım.
- Storyboard'u yapılandırılmış ister, sahne sahne doğrularım.
- Videoya tek kuruş harcamadan önce durağan kareleri onaylatırım.
- Her üretimi state'i, timeout'u ve retry tavanı olan asenkron bir iş olarak ele alırım.
- Klipler uyuyorsa stream copy ile birleştiririm, uymuyorsa bir kez yeniden encode ederim.

Production versiyonu [The Creative Factory](/tr/quests/creative-factory)'de duruyor; :cmd[open forge] onu aşama aşama gösteriyor. Aynı planla-sonra-üret şeklini taşıyan, Telegram'dan yönetilen bir içerik sistemi de :cmd[open social].
