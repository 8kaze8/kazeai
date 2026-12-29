---
key: n8n-hr-automation-leave-requests-applicant-screening
slug: n8n-ile-ik-otomasyonu-izin-talebi-aday-on-eleme
title: "n8n ile İK otomasyonu: bir Slack izin akışı ve binlerce başvurudan sonra"
subtitle: "n8n üzerinde kurduğum iki İK akışı, 91 node'luk izin akışı ve kural tabanlı aday ön elemesi; neyi ölçtüğümle ve kopyalamaya değer parçalarıyla."
date: 2026-12-16
category: Otomasyon
tags: ["#N8N", "#AUTOMATION", "#WORKFLOWS"]
read_time: 5 min
seo_title: "n8n ile İK otomasyonu: izin talebi ve aday ön eleme"
seo_description: "n8n ile İK otomasyonu: 91 node'luk Slack izin akışı ve binlerce başvuruyu kurallarla ayıklayan ön eleme. Mimarisi ve kopyalanacak parçalarıyla."
---

- İzin talepleriyle başla: süreç belli, risk düşük.
- Başvuruları LLM değil, yazılı kurallar elesin.
- Kurallardan geçen her başvuruyu bir insan okusun.

İK otomasyonu en iyi, hep aynı biçimde gelen taleplerde çalışıyor: Slack'te bir
izin talebi, bir form üzerinden gelen iş başvurusu.

Workflow her talebi doğru kişilere götürüyor, kararı Airtable'a yazıyor ve
herkese ne olduğunu haber veriyor.

NativeMinds'ta n8n üzerinde iki tane kurdum: bir izin talebi akışı (şirket izni
sonradan kendi iç sistemine taşıdı) ve binlerce başvuruyu işleyen bir aday ön
elemesi.

Aşağıda ikisinin nasıl kurulduğu, neyi ölçmen gerektiği ve en çok
arkasında duracağım tasarım kararı var: ön elemeyi kurallar yapıyor, içinde LLM yok.

## İK evrak işi neden en iyi ilk otomasyon

n8n'de yeniysen ve ilk production workflow'unu arıyorsan, İK iyi bir başlangıç.
Süreç zaten kâğıt üzerinde var, kurallar bir yerde yazılı.

Beklemekten de kimse hoşlanmıyor. Bir yöneticinin DM'lerinde günlerce bekleyen
izin talebi aynı anda iki kişiyi sinir ediyor.

Üstelik hataları affediyor. Reklam açan bir akıştaki hata para harcatabilir.
İzin akışındaki hata yanlış kişiye bir Slack mesajı atar, öğle yemeğinden önce
düzeltirsin.

Webhook, bekleme, onay ve hata dallarını, en kötü ihtimalin biraz mahcubiyet
olduğu bir işte öğrenmiş olursun.

Bu akışların görev sayfası [Guild Hall](/tr/quests/guild-hall): :cmd[open guild] içinde küçük bir demo
var; izin istiyorsun, sonra hem yönetici hem İK olarak kendin onaylıyorsun.

## İzin talepleri: 91 node'luk Slack akışı

Akış kâğıt üzerinde kısaydı:

1. Çalışan Slack'ten izin istedi.
2. Yönetici onayladı ya da reddetti.
3. İK onayladı ya da reddetti.
4. Onaylanan izin Airtable'a ve takvime düştü, günlük izin raporunda
   göründü.

91 node tutmasının sebebi, her okun arkasında gerçek iş olmasıydı: yöneticinin
kim olduğunu bulmak, iki adımdaki reddi ele almak, çalışana her aşamada haber
vermek, iki sisteme yazmak ve günlük raporu bir takvime göre üretmek.

Talep yönetici → İK → Airtable, takvim ve rapor yolunu kimse peşine düşmeden
tamamlıyordu.

Kendin kuracaksan bazı mekanikler diğerlerinden daha önemli.

Onaylar birer duraklama. n8n'de onaylayana
[Slack'ten onaylayıp reddedebileceği bir mesaj](https://docs.n8n.io/integrations/builtin/app-nodes/n8n-nodes-base.slack/approvals)
atıyorsun, sonra biri tıklayana kadar akışı durduruyorsun.

Duraklamayı kendin kuracaksan n8n'in
[Wait node'u](https://docs.n8n.io/build/flow-logic/wait/) belirli bir süre sonra
ya da bir webhook tetiklenince devam edebiliyor; buton tıklaması o webhook
oluyor. Her duraklamayı küçük ve isimli tut.

Bir bakışta tanıyamadığın bekleyen bir execution, yolda bir destek talebi
demektir.

Kayıt Airtable, sohbet Slack. Slack thread'i ne derse desin İK'nın güvendiği şey
Airtable satırı. Kararı önce oraya yaz, mesajları sonra gönder.

Günlük raporu talep akışının bir dalı değil, kendi zamanlanmış workflow'u olarak
kur. Talep işleme olaylara tepki veriyor, raporlama saate bakıyor.

İkisini karıştırınca ikisinde de hata ayıklamak zorlaşıyor. (Çok daha büyük
ölçekte zamanlanmış işlerin kendi dertleri var; onları
[durable workflow yazısında](/tr/research/yapay-zeka-pipeline-durable-workflow)
anlattım.)

## Akış çalışınca neyi ölçmeli

İzin akışı her adımda bir zaman damgası yazıyor, yani ölçüm bedavaya geliyor.
Küçük bir dashboard'a koyacağım üç şey:

- Kaç talep onaylanıyor, kaçı reddediliyor.
- Talepten karara kadar geçen süre: hem medyan hem yavaş kuyruk.
- Aylık talep sayısı; akışın benimsendiğini buradan görürsün.

Onay oranı, onay adımının asıl ne işe yaradığını söylüyor. Çoğu şirkette izin
taleplerinin neredeyse hepsi sorunsuz; kapı bekçiliği akışın işinin küçük bir
parçası.

Asıl iş hız ve temiz kayıt: kimsenin yöneticinin peşinden koşması, İK'nın
takvimi aklından yeniden kurması gerekmiyor.

Benim daha çok bakacağım yer kuyruk. Hızlı bir medyan, onaylayan tatilde olduğu
için günlerce bekleyen talepleri saklayabiliyor.

Akışı genişletecek olsam ilk iş, birkaç saat sonra onaylayana giden bir
hatırlatma, ardından da yedek bir onaylayan olurdu.

Kayıtlara geçsin: bu işte şansa yer yok. Akışta hiçbir adım :cmd[roll d20]
atmıyor.

## Tally, n8n ve Airtable ile aday ön eleme

İkinci akış iki pozisyonun başvurularını işledi: Product Manager ve UA Manager.
Mimari üç araçtan oluşuyordu:

- Başvuru formu Tally'de. Her gönderimde Tally yanıtı bir webhook adresine
  POST isteğiyle JSON olarak
  [gönderiyor](https://tally.so/help/webhooks). Bir signing secret tanımlayabiliyorsun;
  böylece her istek, payload'a güvenmeden önce kontrol edebileceğin bir SHA-256
  imzası taşıyor.
- n8n webhook'u alıyor ve geçti/elendi kurallarını uyguluyor.
- Airtable her adayı ve sonucu tutuyor.

Kurallara uymayan adaylara otomatik ve kibar bir ret e-postası gitti. Geri
kalan herkesin başvurusu bir insana gitti.

Kurallar, form cevaplarına karşı yapılan sade kontrollerdi. Skor modeli yok,
prompt yok, CV ile ilan arasında benzerlik ölçümü yok.

## Ön elemede neden LLM'e yer vermezdim

Bütün gün LLM workflow'u kuruyorum ve bu ön elemede model yok. Bunu iki sebeple
savunurum, bir de çekincem var.

Hukuk, işe alımda yapay zekâyı ciddiye alıyor.

AB Yapay Zekâ Yasası'nın
[Ek III'ü](https://artificialintelligenceact.eu/annex/3/), işe alım ya da seçim
için kullanılması amaçlanan yapay zekâ sistemlerini, özellikle iş başvurularını
analiz edip filtreleyenleri ve adayları değerlendirenleri, yüksek riskli
sayıyor.

Bu sistemlerin kuralları, ilk plandan daha geç,
[2 Aralık 2027'de uygulanmaya başlıyor](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai).

Türkiye'de
[6698 sayılı KVKK](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6698&MevzuatTur=1&MevzuatTertip=5)
11. madde, verilerin münhasıran otomatik sistemlerle analiz edilmesiyle kişinin
aleyhine bir sonuç çıkmasına itiraz hakkı tanıyor.

Avukat değilim, bu da hukuki tavsiye değil. Ama açıklaması en kolay tasarımı
seçmek için hukuk tek başına yeterli bir sebep.

Bir kural tek cümleyle açıklanabiliyor. "Formda X yazdığı için elendin",
adayın anlayabileceği ve itiraz edebileceği bir cevap. "Model sana 0,41 verdi"
değil.

:::play{kind=sort ask="Kurallar: portfolyo linki ve pozisyonda en az 2 yıl. Hangi başvuru nereye gider?"}
- Bir insan okur
  - Portfolyo linki var, pozisyonda tam 2 yıl

    "En az 2" 2'yi de kapsıyor. İki kural da tamam, sıra insanda.
  - Portfolyo linki var, 6 yıl, ön yazıda yazım hataları

    Hiçbir kural yazım hatasından söz etmiyor. Önemli olup olmadığına insan karar verir.
- Otomatik cevap
  - Portfolyo linki yok, pozisyonda 9 yıl

    Sebep tek cümleye sığıyor: formda portfolyo linki yok. Dokuz yıl bir kuralı silmiyor.
  - Portfolyo linki var, pozisyonda 1 yıl

    Kural en az 2 diyor, formda 1 yazıyor. Aday bunu kontrol edip itiraz edebilir.
:::

Çekincem şu: kurallar da otomatik. Kural tabanlı bir filtre de insanlar hakkında
otomatik karar veriyor; o yüzden kriterler yazılı olmalı, işe alım yöneticisiyle
üzerinde anlaşılmalı ve gözden geçirilebilmeli.

Modeli dışarıda tutmak bir kara kutuyu kaldırıyor, sorumluluğu kaldırmıyor.

## Binlerce başvurudan sonra bir insan hâlâ neyi okuyor

Binlerce başvuru kurallarla ön elemeden geçti. Uymayanlara otomatik ve kibar
bir cevap gitti. Gerisi bir insana ulaştı ve baştan sona okundu.

Kazancı kendi süreçin için hesaplamak kolay, çünkü maliyet okuma süresi.
Yuvarlak, uydurma bir parti için hesap şöyle:

:::chart{caption="Temsili: elenen her 1.000 başvuruda kazanılan saat"}
| Bir başvuruyu okuma (dk) | Kazanılan saat |
|---|---|
| 2 | 33 |
| 3 | 50 |
| 4 | 67 |
| 5 | 83 |
:::

Bu sadece okuma süresini sayıyor, kimsenin yazmak zorunda kalmadığı e-postaları
değil. Bir de kuralların, bir insanın da kenara koyacağı başvuruları elediğini
varsayıyor.

Bu varsayımı ara ara elenen yığından bir örneklem okuyarak kontrol et.

Hoşuma giden kısım: ön eleme sadece yazılı kurallara takılanları ayıkladı,
gerisini insanlar okudu. Takdir gerektiren kararlar insanda kaldı.

## İlk günden yeniden kullanılabilir yapacağım parçalar

İki akışa da baştan başlasam bu parçaları hemen sub-workflow'a çekerdim.

Sub-workflow diğer workflow'lardan bir fonksiyon gibi çağrılıyor ve n8n
[seçili node'ları tek bir sub-workflow'a çevirebiliyor](https://docs.n8n.io/build/flow-logic/convert-to-sub-workflows/).
Kendi n8n akışlarını kuracaksan buradan başla:

- "Birine sor ve bekle": butonlu bir Slack mesajı at, dur, kararı döndür. Bir
  izin akışındaki iki onay adımı da bu şekilde.
- "Kaydı yaz": Airtable satırını oluştur ya da güncelle, başaramazsa hatayı
  sessizce yutma.
- "Kişiye haber ver": durum mesajlarını biçimlendirip gönderen tek bir yer,
  böylece dil tutarlı kalıyor.
- "Webhook'u doğrula": başka hiçbir şey çalışmadan önce Tally'nin imzasını
  kontrol et.

İzin talepleri, :alba[kedinin]{coat=tabby say="16 saat uyku izni talep ediyorum."} fikri olan tek
workflow; gerçi hiç talep açmadı.

## Başlayan bir İK ekibine söyleyeceklerim

- İzin talepleriyle başla. Süreç belli, risk düşük. Kimsenin cevap peşinde
  koşmadığını insanlar da fark ediyor.
- Airtable'ı (ya da ne kullanıyorsan onu) tek doğru kaynak yap, Slack'i
  bildirim katmanı olarak gör.
- Karara kadar geçen süreyi ilk günden ölç, hem medyanı hem yavaş kuyruğu.
  Hiçbir geri bildirim formunun söyleyemeyeceği şeyi söylüyor.
- Başvuruları adayın yüzüne söyleyebileceğin kurallarla ele, geçen her
  başvuruda bir insan olsun ve kriterleri yazıya dök.
- Hâlâ araç seçiyorsan seçenekleri
  [n8n, Zapier ve Make karşılaştırmasında](/tr/research/n8n-zapier-make-karsilastirma)
  anlattım.
