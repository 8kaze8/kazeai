---
key: durable-workflows-ai-pipelines
slug: yapay-zeka-pipeline-durable-workflow
title: "Yapay zeka pipeline'ları için durable workflow: run başarımız nasıl neredeyse kusursuz hale geldi"
subtitle: "Dakikalarca süren üretim işleri için step, retry ve kaldığı yerden devam; hataları sabaha insanın merge ettiği PR'lara çeviren bir gece triage agent'ı."
date: 2026-12-16
category: Mühendislik
tags: ["#WORKFLOWS", "#AGENTS", "#CODE", "#AUTOMATION"]
read_time: 6 min
seo_title: "Yapay zeka pipeline'ları için durable workflow"
seo_description: "Durable workflow ile yapay zeka pipeline'ı: uzun video işleri için step, retry ve devam; hatalardan insanın merge ettiği PR'lar açan bir gece agent'ı."
---

Durable workflow, çökmeye, deploy'a ve kaprisli tedarikçilere rağmen işini bitiren kod demek. Her step'in sonucu bittiği anda kaydediliyor, hata veren step tek başına tekrar deneniyor, bir kesinti olursa run baştan değil son tamamlanan step'ten devam ediyor. Tek bir işin bir saate yakın sürebildiği yapay zeka pipeline'larında bu, "tekrar dene" ile "baştan yap" arasındaki fark.

NativeMinds'ta Marketing OS'taki bütün pipeline'lar durable: kreatif üretiminden reklam lansman akışına kadar. 2026 boyunca on binlerce kez çalıştılar ve run başarısı baharda topallayan bir yerden Kasım'a kadar neredeyse kusursuza çıktı. Bu pipeline'ların 13'ünü ben yazdım. Aşağıda yapay zeka üretiminin neden bu yapıyı istediğini, motoru nasıl seçeceğimi ve geceleri etrafında dönen operasyonu anlatıyorum.

## Yapay zeka pipeline'ları neden başka türlü bozuluyor

Normal bir web isteği milisaniyeler sürer, ya çalışır ya çalışmaz. Üretim pipeline'ında tablo şöyle:

- Brief'ten bitmiş statik reklama birkaç dakika. Storyboard'lu bir video ise bir saate yakın.
- Bir run'da birden çok tedarikçi var: sahne planı bir modelde, kareler başka birinde, ses bir üçüncüsünde, sonra birleştirme. Herhangi biri timeout verebilir ya da seni rate limit'e takabilir.
- Video modelleri asenkron: işi gönderiyor, bitene kadar yokluyorsun (polling).
- Altıncı step patladı diye bütün pipeline'ı baştan çalıştırmak, bir ile beş arasındaki step'lere yeniden para ödemek demek.

Bunları yan yana koyunca "isteği tekrar gönder" cevap olmaktan çıkıyor. Bir video render'ı 40. dakikada düşerse tekrar denemek istediğin şey render, storyboard değil.

## Durable execution, düz Türkçeyle

Dört fikir işin çoğunu taşıyor.

Step'ler: pipeline'ı iş birimlerine bölüyorsun, her birinin girdisi ve çıktısı kaydediliyor. [Vercel'in Workflow SDK'sında](https://vercel.com/blog/introducing-workflow) step, `"use step"` ile işaretlenmiş bir fonksiyon. Onları yöneten fonksiyon da `"use workflow"` ile işaretleniyor.

Step bazında retry: hata veren step tek başına tekrar deneniyor. Workflow SDK'da [step'ler varsayılan olarak 3 kez tekrar deneniyor](https://workflow-sdk.dev/docs/foundations/errors-and-retries), bunu step başına değiştirebiliyorsun, tekrar denemenin anlamsız olduğu yerde de `FatalError` fırlatıyorsun.

Replay: bir çökme ya da deploy sonrası workflow fonksiyonu baştan çalışıyor, ama tamamlanmış step'ler yeniden çalışmak yerine kayıtlı sonuçlarını dönüyor. Workflow kodunun deterministik olması, yan etkilerin de step'lerde durması bu yüzden şart.

Uyku ve devam: bir workflow saniyelerce ya da günlerce bir sunucuyu meşgul etmeden bekleyebiliyor. Polling'i yanan bir döngüden ucuz bir beklemeye çeviren şey bu.

Bir video işinin iskeleti şöyle. Temsilî bir taslak, bizim kodumuz değil:

```ts
import { sleep, FatalError } from "workflow";

export async function renderAd(briefId: string) {
  "use workflow";
  const plan = await planScenes(briefId);
  const jobId = await submitVideo(plan);
  for (let i = 0; i < 40; i++) {
    const job = await checkVideo(jobId);
    if (job.status === "done") return await saveVideo(job.url);
    await sleep("30s");
  }
  throw new Error(`video ${jobId} never finished`);
}

async function submitVideo(plan: ScenePlan) {
  "use step";
  const res = await fetch(VIDEO_API, { method: "POST",
    body: JSON.stringify(plan) });
  if (res.status === 400) throw new FatalError("bad request");
  if (!res.ok) throw new Error(`vendor ${res.status}`); // retried
  return (await res.json()).id as string;
}
```

Deploy döngünün 17. turuna denk gelirse run 17'den devam ediyor. `planScenes` yeniden çalışmıyor, kimse onun parasını iki kez ödemiyor.

Dokümantasyondaki bir uyarıyı buraya aynen taşıyorum: yan etkisi olan step'ler tekrar deneniyorsa [idempotent](https://workflow-sdk.dev/docs/foundations/idempotency) olmak zorunda. Durability sana "en az bir kez" veriyor. "Tam bir kez" senin işin.

## Motor seçimi: Vercel Workflow, Temporal, Inngest, Cloudflare, n8n

Hepsi step, retry ve kaldığı yerden devam veriyor. Farklar, kodunun nerede çalıştığında ve ne kadar altyapıya sahip olmak istediğinde.

Vercel'in Workflow SDK'sı durability'yi düz TypeScript fonksiyonlarına direktif olarak ekliyor; beklerken kaynak harcamayan bir `sleep()` ve workflow'un bekleyebildiği webhook'lar var. Marketing OS pipeline'ları bunun üzerinde çalışıyor. Dokümantasyon: [vercel.com/docs/workflow](https://vercel.com/docs/workflow).

Temporal ağır sıklet: workflow'lar, activity'ler ve kendi cluster'ı (self-hosted ya da cloud). Ocak 2026'da [AI SDK entegrasyonunu](https://temporal.io/blog/building-durable-agents-with-temporal-and-ai-sdk-by-vercel) çıkardı; her model çağrısını bir activity olarak çalıştırıyor, böylece çağrı kaydediliyor, rate limit ya da ağ hatasından sonra tekrar deneniyor. Çok ekip ve uzun ömürlü workflow varsa ilk ona bakardım. [Dokümantasyon](https://docs.temporal.io/).

Inngest, step bazında retry ve checkpoint'li, event güdümlü fonksiyonlar sunuyor. [Agent'lar için durable execution yazısı](https://www.inngest.com/blog/durable-execution-key-to-harnessing-ai-agents), kaldığı yerden devam etmenin pahalı LLM çağrılarını tekrarlamaktan kurtardığını anlatıyor. [Dokümantasyon](https://www.inngest.com/docs).

Cloudflare Workflows, Workers üzerinde durable step'ler çalıştırıyor; bir insan onayını ya da webhook'u beklemek için `step.sleep()` ve `step.waitForEvent()` var. [Dokümantasyon](https://developers.cloudflare.com/workflows/).

n8n aynı anlamda bir durable execution motoru değil, ama node bazında retry ayarı ve bir Wait node'u var. Üzerinde 25'ten fazla production workflow çalıştırıyorum. n8n video workshop'umun büyük kısmı polling döngüleri ve state machine'lerdi; durable motorların kodda çözdüğü problem de bu. Görsel araçta ne zaman kalınır, ne zaman koda geçilir, [n8n, Zapier ve Make karşılaştırmasında](/tr/research/n8n-zapier-make-karsilastirma) yazdım.

Benim kuralım: uygulaman nerede çalışıyorsa orada çalışan motoru seç. Kavramlar taşınıyor, operasyon yükü taşınmıyor.

## Geçiş: eski bir runner'ın ~11 bin satırını emekliye ayırmak

Durable pipeline'lardan önce işler eski bir runner'dan geçiyordu. Durable workflow'a geçince o runner'ın ~11 bin satırını emekliye ayırdık.

Durable execution için elimdeki en dürüst argüman bu rakam. Elle yazılmış bir runner, bir motorun yaptığı her şeyi kendisi yapmak zorunda: durumu bir tabloda tutmak, neyin takıldığına karar vermek, backoff ile tekrar denemek, hangi step'in bittiğini hatırlamak, deploy sonrası toparlanmak. Bunların her biri birinin bakımını yaptığı ve gece 3'te kimsenin test etmediği kod. Motorla bunun çoğu `"use step"` ve bir retry politikasına dönüşüyor.

Geçiş yapacaksan tavsiyem: pipeline'ları birer birer taşı, en çok patlayandan başla. Motoru en kötü vakanda öğrenirsin, işe yarıyorsa da erkenden görünür. "Çalışan şeyi neden yeniden yazıyorsun" sorusu geldiğinde elinde bir cevap olur.

## Topallayan run'lardan neredeyse kusursuza

:::chart{caption="Temsili: 6 step'lik pipeline'da 6. step düşerse yeniden çalışan step"}
| Yaklaşım | Yeniden çalışan step |
|---|---|
| Bütün pipeline'ı baştan çalıştırmak | 6 |
| Düşen step'i durable retry ile denemek | 1 |
:::

Bütün argüman bu tabloda: düşen step yeniden çalışıyor, öncesindeki beş step kayıtlı sonuçlarını dönüyor. Kendi trendimiz için ise sana düzgün bir dağılım veremem: şu kadarı retry'dan, şu kadarı triage agent'ından. Kontrollü bir deney değil; motor, pipeline'lar ve hata yönetimi aynı aylarda birlikte değişti. Söyleyebileceğim şey, durable execution'ın tasarım gereği nerede yardım ettiği:

- tedarikçinin geçici hataları run'ı düşürmek yerine step'te tekrar deneniyor
- deploy'lar yarıdaki run'ları öldürmüyor
- bir 429, çökmek yerine pencerenin açılmasını bekleyebiliyor (Workflow SDK'da `retryAfter` ile `RetryableError`)
- hatalı girdi, asla çalışmayacak bir şeye üç retry yakmak yerine `FatalError` ile hızlıca düşüyor

Asıl ilginç kısım hâlâ düşen az sayıdaki run. Sıradaki düzeltmeler oradan çıkıyor, bu da beni gece vardiyasına getiriyor.

## Kendi kendine işleyen operasyon: zamanlanmış işler ve hata imzaları

Pipeline'ların etrafında düzinelerce zamanlanmış iş var: gece kreatif etiketleme, saatlik harcama defteri, 5 ve 15 dakikada bir ani artış alarmı, iki saatte bir çalışan alternatif arama agent'ı. Defterin kendi yazısı var: [yapay zeka maliyet kontrolü ve hayalet maliyetler](/tr/research/yapay-zeka-maliyet-kontrolu). Gece vardiyasının tamamı [The Night Watch](/tr/quests/night-watch) sayfasında, :cmd[open night] de bir geceyi oynatıyor.

Bütün bunlar hata üretiyor ve hataları kendi sistemimizde takip ediyoruz; her olay bir imzaya gruplanıyor. İmzanın arkasındaki fikir genelde şu: hatanın değişken kısımlarını (id'ler, zaman damgaları, URL'ler) atıyorsun, bin tane "8f3a… işinde timeout" olayı üzerine düşünebileceğin tek bir satıra iniyor. Bu gruplama olmadan hataları okuyan bir agent boğulurdu. Bir insan da.

## Gece triage agent'ı: hata giriyor, PR çıkıyor, merge'ü hâlâ insan yapıyor

Her gece, :alba[kimse uyanık değilken]{coat=tabby say="Ben uyanığım. Her şeyi gördüm."}, bir triage agent'ı günün hatalarını okuyor. Her yeni imzayı inceliyor, bulduğunu not ediyor, sebep bizim kodumuzdaysa bir düzeltme PR'ı açıyor. Artık çoğu hata için kimse uyanmadan bir düzeltme PR'ı hazır oluyor ve bu PR'ların neredeyse hepsi merge ediliyor.

Yine de bunu doğru yönden oku. İncelemelerin önemli bir kısmı PR ile bitmiyor, ben de böyle olmasını isterim. Bir hata, tedarikçinin kötü bir saati olabilir; doğru düzeltme de "retry halletti". Her hataya PR açan bir agent spam makinesi olurdu.

Agent PR açıyor, merge etmiyor. Her PR, insan kodunun geçtiği incelemeden geçiyor: önce yerel yapay zeka kod reviewer'ı, sonra insan onayı. Bunu [yapay zeka kodlama agent'ları için guardrail yazısında](/tr/research/claude-code-hook-yapay-zeka-kod-inceleme) anlattım. Herhangi bir mimari toplantıda savunacağım çizgi bu: agent'lar gece production koduna değişiklik önerebilir, karar sabah insanın.

## İşe yaramayanlar ve sınırlar

- Durable, güvenli demek değil. Replay ve retry, idempotent olmayan bir yan etkiyi gönül rahatlığıyla tekrarlar. Para harcayan ya da Meta veya TikTok'ta bir şey oluşturan her şeyin bir idempotency anahtarı olmalı. [İnsan onaylı reklam lansmanı](/tr/research/insan-onayli-reklam-otomasyonu) kreatif ile reklam arasındaki bağı doğrulayamadığında tahmin yürütmüyor, duruyor. Aynı içgüdü.
- Determinizm can yakar. Workflow kodunda (step yerine) `Date.now()` ya da rastgele bir id, replay'de farklı davranır. Onları step'te tut.
- Retry sinsi bozulmayı saklar. Her seferinde üçüncü denemede başarılı olan bir step dashboard'da yeşil görünür. Sadece sonuçları değil, deneme sayılarını da izle.
- Neredeyse kusursuz, kusursuz değil. Tedarikçiler hiçbir retry'ın düzeltemeyeceği şekillerde hâlâ bozuluyor. Bazı run'lar insan istiyor, bunda sorun yok.

## Pazartesi sabahı ilk iş

1. Pipeline'ını step'ler olarak çiz. Bir adım para harcıyorsa ya da birkaç saniyeden uzun sürüyorsa kendi step'i olsun.
2. Uygulamanın çalıştığı yerde çalışan motoru seç.
3. Retry'ı açmadan önce her yan etkiyi idempotent yap.
4. Asla çalışmayacak girdiler için `FatalError` (ya da motorundaki karşılığı) kullan.
5. Hataları bir agent'a okutmadan önce imzalara grupla.
6. Agent gece PR açsın. Sabah bir insan merge etsin.

Bu pipeline'ların nasıl çalıştığını okumak yerine ne ürettiğini görmek istersen, :cmd[open forge] [The Creative Factory](/tr/quests/creative-factory) sayfasını açıyor.
