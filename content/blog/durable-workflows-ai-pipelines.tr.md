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

- Biten her step kaydediliyor, çökme seni başa döndürmüyor.
- Bütün run'ı değil, düşen step'i tekrar dene.
- Retry'ı açmadan önce yan etkileri idempotent yap.

Durable workflow, çökmeye, deploy'a ve kaprisli tedarikçilere rağmen işini bitiren kod demek.

Her step'in sonucu bittiği anda kaydediliyor, hata veren step tek başına tekrar deneniyor, bir kesinti olursa run baştan değil son tamamlanan step'ten devam ediyor.

Tek bir işin bir saate yakın sürebildiği yapay zeka pipeline'larında bu, "tekrar dene" ile "baştan yap" arasındaki fark.

NativeMinds'ta Marketing OS'un bütün pipeline'ları durable: kreatif üretiminden reklam lansman akışına kadar.

2026 boyunca on binlerce kez çalıştılar; run başarısı baharda topallıyordu, Kasım'a gelince neredeyse kusursuza çıktı. Bu pipeline'ların 13'ünü ben yazdım.

Aşağıda yapay zeka üretiminin neden böyle bir yapı istediğini, motoru nasıl seçeceğimi ve pipeline'ların etrafında geceleri dönen operasyonu anlatıyorum.

## Yapay zeka pipeline'ları neden başka türlü bozuluyor

Normal bir web isteği milisaniyeler sürer, ya çalışır ya çalışmaz. Üretim pipeline'ında durum şöyle:

- Brief'ten bitmiş statik reklama birkaç dakika. Storyboard'lu bir video ise bir saate yakın.
- Bir run'da birden çok tedarikçi var: sahne planı bir modelde, kareler başka birinde, ses bir üçüncüsünde, sonra birleştirme. Herhangi biri timeout verebilir ya da rate limit'e takılmana yol açabilir.
- Video modelleri asenkron: işi gönderiyor, bitene kadar yokluyorsun (polling).
- Altıncı step patladı diye bütün pipeline'ı baştan çalıştırırsan, ilk beş step'in parasını ikinci kez ödersin.

Bunları yan yana koyunca "isteği tekrar gönder" cevap olmaktan çıkıyor. Bir video render'ı 40. dakikada düşerse tekrar denemek istediğin şey render'ın kendisi, storyboard değil.

## Durable execution, düz Türkçeyle

İşin çoğunu dört fikir taşıyor.

Step'ler: pipeline'ı iş birimlerine bölüyorsun, her birinin girdisi ve çıktısı kaydediliyor. [Vercel'in Workflow SDK'sında](https://vercel.com/blog/introducing-workflow) step, `"use step"` ile işaretlenmiş bir fonksiyon.

Onları yöneten fonksiyon da `"use workflow"` ile işaretleniyor.

Step bazında retry: hata veren step tek başına tekrar deneniyor.

Workflow SDK'da [step'ler varsayılan olarak 3 kez tekrar deneniyor](https://workflow-sdk.dev/docs/foundations/errors-and-retries), bunu step başına değiştirebiliyorsun, tekrar denemenin anlamsız olduğu yerde de `FatalError` fırlatıyorsun.

Replay: bir çökme ya da deploy sonrası workflow fonksiyonu baştan çalışıyor, ama tamamlanmış step'ler yeniden çalışmak yerine kayıtlı sonuçlarını dönüyor.

Workflow kodunun deterministik olması, yan etkilerin de step'lerde durması bu yüzden şart.

Uyku ve devam: bir workflow saniyelerce ya da günlerce [kaynak tüketmeden](https://workflow-sdk.dev/docs/api-reference/workflow/sleep) bekleyebiliyor. Polling'i CPU yakan bir döngüden ucuz bir beklemeye çeviren şey bu.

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

:::play{kind=spot ask="Sunucu 3. step'in ortasında çöküyor. Sırada hangi step çalışır?"}
- [ ] Step 1 · Sahneleri planla · sonuç kayıtlı

  Workflow kodu baştan oynatılıyor ama bu step kayıtlı sonucunu geri veriyor.
- [ ] Step 2 · Kareleri üret · sonuç kayıtlı

  Kareler kayıtlı. Yeniden üretmek yeniden ödemek olurdu.
- [x] Step 3 · Videoyu render et · kayıtlı sonuç yok

  Kayıtlı sonucu olmayan ilk step bu, iş buradan devam ediyor.
- [ ] Step 4 · Videoyla sesi birleştir · başlamadı

  Step 3'ün videosuna ihtiyacı var, o da henüz yok.
:::

Dokümantasyondaki bir uyarıyı aynen aktarıyorum: tekrar denenen step'in yan etkisi varsa [idempotent](https://workflow-sdk.dev/docs/foundations/idempotency) olmak zorunda. Durability "en az bir kez" garantisi veriyor. "Tam bir kez" kısmı sana kalmış.

## Motor seçimi: Vercel Workflow, Temporal, Inngest, Cloudflare, n8n

Hepsinde step, retry ve kaldığı yerden devam var. Fark, kodunun nerede çalıştığı ve altyapıyı ne kadar kendin yönetmek istediğin.

Vercel'in Workflow SDK'sı durability'yi düz TypeScript fonksiyonlarına direktif olarak ekliyor; beklerken kaynak yemeyen bir `sleep()` var, workflow [webhook da bekleyebiliyor](https://workflow-sdk.dev/docs/api-reference/workflow/create-webhook).

Marketing OS pipeline'ları bunun üzerinde çalışıyor. Dokümantasyon: [vercel.com/docs/workflows](https://vercel.com/docs/workflows).

Temporal ağır sıklet: workflow'lar, activity'ler ve kendi cluster'ı (self-hosted ya da cloud).

Ocak 2026'da [AI SDK entegrasyonunu](https://temporal.io/blog/building-durable-agents-with-temporal-and-ai-sdk-by-vercel) çıkardı; her model çağrısını bir activity olarak çalıştırıyor, böylece çağrı kaydediliyor, rate limit ya da ağ hatasından sonra tekrar deneniyor.

Çok ekip ve uzun ömürlü workflow'lar varsa ilk ona bakardım. [Dokümantasyon](https://docs.temporal.io/).

Inngest, event tabanlı fonksiyonlar sunuyor; checkpoint'ler ve [her step için ayrı bir retry sayacı](https://www.inngest.com/docs/durable-execution/guides-and-advanced/error-handling/retries) var.

[Agent'lar için durable execution yazısı](https://www.inngest.com/blog/durable-execution-key-to-harnessing-ai-agents), kaldığı yerden devam etmenin pahalı LLM çağrılarını baştan yapmaktan kurtardığını anlatıyor. [Dokümantasyon](https://www.inngest.com/docs).

Cloudflare Workflows, Workers üzerinde durable step'ler çalıştırıyor; ara vermek için `step.sleep()`, bir insan onayını ya da webhook'u beklemek için [`step.waitForEvent()`](https://developers.cloudflare.com/workflows/build/events-and-parameters/) var. [Dokümantasyon](https://developers.cloudflare.com/workflows/).

n8n bu anlamda bir durable execution motoru değil, ama [her node'da bir retry ayarı](https://docs.n8n.io/build/understand-workflows/workflow-components/work-with-nodes) ve uzun beklemelerde run'ı veritabanına alan bir [Wait node'u](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.wait) var.

Üzerinde 25'ten fazla production workflow çalıştırıyorum. n8n video workshop'umun büyük kısmı polling döngüleri ve state machine'lerle doluydu; durable motorların kodda çözdüğü sorun da bu.

Görsel araçta ne zamana kadar kalınır, ne zaman koda geçilir, [n8n, Zapier ve Make karşılaştırmasında](/tr/research/n8n-zapier-make-karsilastirma) yazdım.

Benim kuralım: uygulaman nerede çalışıyorsa orada çalışan motoru seç. Kavramlar taşınıyor, operasyon yükü taşınmıyor.

## Geçiş: eski bir runner'ın ~11 bin satırını emekliye ayırmak

Durable pipeline'lardan önce işler eski bir runner'dan geçiyordu. Durable workflow'a geçince o runner'ın ~11 bin satırını emekli ettik.

Durable execution için elimdeki en dürüst argüman bu rakam.

Elle yazılmış bir runner, motorun yaptığı her şeyi kendi yapmak zorunda: durumu bir tabloda tutmak, neyin takıldığına karar vermek, backoff ile tekrar denemek, hangi step'in bittiğini hatırlamak, deploy sonrası toparlanmak.

Bunların her biri, birinin bakımını yapması gereken ve gece 3'te kimsenin test etmediği kod. Motor kullanınca bunların çoğu `"use step"` ile bir retry politikasına iniyor.

Geçiş yapacaksan tavsiyem: pipeline'ları birer birer taşı, en çok patlayandan başla. Motoru en kötü vakada öğrenmiş olursun, işe yarıyorsa da bu erkenden belli olur.

"Çalışan şeyi neden yeniden yazıyorsun" sorusu geldiğinde elinde bir cevap olur.

## Topallayan run'lardan neredeyse kusursuza

:::chart{caption="Temsili: 6 step'lik pipeline'da 6. step düşerse yeniden çalışan step"}
| Yaklaşım | Yeniden çalışan step |
|---|---|
| Bütün pipeline'ı baştan çalıştırmak | 6 |
| Düşen step'i durable retry ile denemek | 1 |
:::

Bütün argüman bu tabloda: düşen step yeniden çalışıyor, öncesindeki beş step kayıtlı sonuçlarını dönüyor.

Kendi trendimizi ise böyle bölüştüremem: şu kadarı retry sayesinde, şu kadarı triage agent'ı sayesinde diyemiyorum. Kontrollü bir deney değil; motor, pipeline'lar ve hata yönetimi aynı aylarda birlikte değişti.

Söyleyebileceğim tek şey, durable execution'ın tasarım gereği nerede işe yaradığı:

- tedarikçinin geçici hataları run'ı düşürmek yerine step'te tekrar deneniyor
- deploy'lar yarıdaki run'ları öldürmüyor
- bir 429 gelince çökmek yerine pencerenin açılmasını bekleyebiliyor (Workflow SDK'da [`retryAfter` ile `RetryableError`](https://workflow-sdk.dev/docs/api-reference/workflow/retryable-error))
- hatalı girdi, asla çalışmayacak bir şeye üç retry yakmak yerine `FatalError` ile hızlıca düşüyor

Asıl ilginç olan, hâlâ düşen o az sayıdaki run. Sıradaki düzeltmeler oradan çıkıyor; bu da bizi gece vardiyasına getiriyor.

## Kendi kendine işleyen operasyon: zamanlanmış işler ve hata imzaları

Pipeline'ların etrafında düzinelerce zamanlanmış iş var: gece kreatif etiketleme, saatlik harcama defteri, 5 ve 15 dakikada bir ani artış alarmı, iki saatte bir çalışan alternatif arama agent'ı.

Defter için ayrı bir yazı var: [yapay zeka maliyet kontrolü ve hayalet maliyetler](/tr/research/yapay-zeka-maliyet-kontrolu). Gece vardiyasının tamamı [The Night Watch](/tr/quests/night-watch) sayfasında, :cmd[open night] de bir geceyi oynatıyor.

Bütün bunlar hata üretiyor ve hataları kendi sistemimizde takip ediyoruz; her olay bir imzaya gruplanıyor.

İmzanın arkasındaki fikir genelde şu: hatanın değişken kısımlarını (id'ler, zaman damgaları, URL'ler) atıyorsun, bin tane "8f3a… işinde timeout" olayı, üzerinde düşünebileceğin tek satıra iniyor.

Bu gruplama olmasa hataları okuyan agent boğulurdu. İnsan da.

## Gece triage agent'ı: hata giriyor, PR çıkıyor, merge'ü hâlâ insan yapıyor

Her gece, :alba[kimse uyanık değilken]{coat=tabby say="Ben uyanığım. Her şeyi gördüm."}, bir triage agent'ı günün hatalarını okuyor.

Her yeni imzayı inceliyor, bulduklarını not ediyor, sebep bizim kodumuzdaysa düzeltme PR'ı açıyor. Artık çoğu hatada kimse uyanmadan bir düzeltme PR'ı hazır oluyor ve bu PR'ların neredeyse hepsi merge ediliyor.

Yine de bunu doğru oku. İncelemelerin önemli bir kısmı PR ile bitmiyor, zaten bitmemesini isterim.

Bir hata tedarikçinin kötü bir saati olabilir; o zaman doğru düzeltme "retry halletti" olur. Her hataya PR açan bir agent spam makinesi olurdu.

Agent PR açıyor, merge etmiyor. Her PR, insanların yazdığı kodla aynı incelemeden geçiyor: önce yerel yapay zeka kod reviewer'ı, sonra insan onayı.

Bunu [yapay zeka kodlama agent'ları için guardrail yazısında](/tr/research/claude-code-hook-yapay-zeka-kod-inceleme) anlattım. Herhangi bir mimari toplantıda savunacağım çizgi bu: agent'lar gece production koduna değişiklik önerebilir, kararı sabah insan veriyor.

## İşe yaramayanlar ve sınırlar

- Durable, güvenli demek değil. Replay ve retry, idempotent olmayan bir yan etkiyi gönül rahatlığıyla tekrarlar. Para harcayan ya da Meta veya TikTok'ta bir şey oluşturan her şeyin bir idempotency anahtarı olmalı. [İnsan onaylı reklam lansmanı](/tr/research/insan-onayli-reklam-otomasyonu) kreatif ile reklam arasındaki bağı doğrulayamadığında tahmin yürütmüyor, duruyor. Aynı içgüdü.
- Determinizm can yakar. Workflow SDK, replay'de değişmesinler diye [`Date` ve `Math.random`'ı sabitliyor](https://workflow-sdk.dev/docs/foundations/workflows-and-steps). Başka bir motorun da bunu yaptığını varsayma: kurallarını oku ya da ikisini de step'te tut.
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
