---
key: n8n-hr-automation-leave-requests-applicant-screening
slug: n8n-ile-ik-otomasyonu-izin-talebi-aday-on-eleme
title: "n8n ile İK otomasyonu: 373 izin talebi ve 2.219 başvurudan sonra"
subtitle: "n8n üzerinde kurduğum iki İK akışı, 91 node'luk izin akışı ve kural tabanlı aday ön elemesi; sayılarıyla ve kopyalamaya değer parçalarıyla."
date: 2026-12-16
category: Otomasyon
tags: ["#N8N", "#AUTOMATION", "#WORKFLOWS"]
read_time: 5 min
seo_title: "n8n ile İK otomasyonu: izin talebi ve aday ön eleme"
seo_description: "n8n ile İK otomasyonu: Slack'ten gelen izin talepleri medyanda ~1 saatte karara bağlanıyor, 2.219 başvuru kurallarla ön elemeden geçti. Mimarisiyle."
---

İK otomasyonu en iyi, öngörülebilir bir biçimde gelen taleplerde çalışıyor:
Slack'te bir izin talebi, bir form üzerinden gelen iş başvurusu. Workflow her
talebi doğru kişilere götürüyor, kararı Airtable'a yazıyor ve herkese ne
olduğunu haber veriyor. NativeMinds'ta n8n üzerinde iki tane kurdum: izin
talepleri (373 talep, karara kadar medyan ~1 saat; şirket izni sonradan kendi
iç sistemine taşıdı) ve aday ön elemesi (2.219 başvuru).

Aşağıda ikisinin nasıl kurulduğu, sayıların ne gösterdiği ve en çok
savunacağım tasarım kararı var: ön elemeyi kurallar yapıyor, içinde LLM yok.

## İK evrak işi neden en iyi ilk otomasyon

n8n'de yeniysen ve ilk production workflow'unu arıyorsan, İK iyi bir başlangıç.
Süreç zaten kâğıt üzerinde var, kurallar bir yerde yazılı. Beklemekten de
kimse hoşlanmıyor. Bir yöneticinin DM'lerinde günlerce bekleyen izin talebi aynı anda
iki kişiyi sinir ediyor.

Üstelik hataları affediyor. Reklam açan bir akıştaki hata para harcatabilir.
İzin akışındaki hata yanlış kişiye bir Slack mesajı atar, öğle yemeğinden önce
düzeltirsin. Webhook, bekleme, onay ve hata dallarını, en kötü ihtimalin biraz
mahcubiyet olduğu bir işte öğrenmiş olursun.

Bu akışların görev sayfası [Guild Hall](/tr/quests/guild-hall): :cmd[open guild] içinde küçük bir demo
var; izin istiyorsun, sonra hem yönetici hem İK olarak kendin onaylıyorsun.

## İzin talepleri: 91 node'luk Slack akışı

Akış kâğıt üzerinde kısa:

1. Çalışan Slack'ten izin istiyor.
2. Yönetici onaylıyor ya da reddediyor.
3. İK onaylıyor ya da reddediyor.
4. Onaylanan izin Airtable'a ve takvime düşüyor, günlük izin raporunda
   görünüyor.

91 node tutmasının sebebi, her okun arkasında gerçek iş olması: yöneticinin kim
olduğunu bulmak, iki adımdaki reddi ele almak, çalışana her aşamada haber
vermek, iki sisteme yazmak ve günlük raporu bir takvime göre üretmek.

Kendin kuracaksan bazı mekanikler diğerlerinden daha önemli.

Onaylar birer duraklama. n8n'de onaylayana onay ve ret butonlu bir mesaj
atıyorsun, sonra biri tıklayana kadar akışı durduruyorsun. n8n'in
[Wait node'u](https://docs.n8n.io/build/flow-logic/wait/) belirli bir süre
sonra ya da bir webhook tetiklenince devam edebiliyor; buton tıklaması o
webhook oluyor. Her duraklamayı küçük ve isimli tut. Bir bakışta tanıyamadığın
bekleyen bir execution, yolda olan bir destek talebidir.

Kayıt Airtable, sohbet Slack. Slack thread'i ne derse desin İK'nın güvendiği şey
Airtable satırı. Kararı önce oraya yaz, mesajları sonra gönder.

Günlük raporu talep akışının bir dalı değil, kendi zamanlanmış workflow'u
olarak kur. Talep işleme olaylara tepki veriyor, raporlama saate bakıyor. İkisini
karıştırınca ikisinde de hata ayıklamak zorlaşıyor. (Çok daha büyük ölçekte zamanlanmış
işlerin kendi dertleri var; onları
[durable workflow yazısında](/tr/research/yapay-zeka-pipeline-durable-workflow)
anlattım.)

## Sayılar ne gösterdi

373 talep boyunca:

- %96'sı onaylandı.
- Karara kadar geçen medyan süre ~1 saat.
- %74'ü 24 saat içinde karara bağlandı.
- Aylık talep ~4,5 kat arttı: yaklaşık 11'den zirvede 51'e.

%96, onay adımının ne işe yaradığı hakkında bir şey söylüyor. Neredeyse kimse
reddedilmiyor; kapı bekçiliği akışın işinin küçük bir parçası. Asıl iş hız ve
temiz kayıt: kimsenin yöneticinin peşinden koşması, İK'nın takvimi hafızadan
yeniden kurması gerekmiyor.

Benim daha çok baktığım sayı %74. Medyan hızlı, ama taleplerin kabaca dörtte
biri bir günden uzun bekliyor. Akışı genişletecek olsam ilk iş, birkaç saat
sonra onaylayana giden bir hatırlatma olurdu.

Kayıtlara geçsin: bu işte şansa yer yok. Akışta hiçbir adım :cmd[roll d20]
atmıyor.

## Tally, n8n ve Airtable ile aday ön eleme

İkinci akış iki pozisyonun başvurularını işledi: Product Manager ve UA Manager.
Mimari üç araçtan oluşuyor:

- Başvuru formu Tally'de. Her gönderimde Tally yanıtı bir webhook adresine
  POST isteğiyle JSON olarak
  [gönderiyor](https://tally.so/help/webhooks). Bir signing secret açabiliyorsun;
  böylece her istek, payload'a güvenmeden önce kontrol edebileceğin bir SHA-256
  imzası taşıyor.
- n8n webhook'u alıyor ve geçti/elendi kurallarını uyguluyor.
- Airtable her adayı ve sonucu tutuyor.

Kuralları geçemeyen adaylara otomatik bir ret e-postası gidiyor. Geri kalan
herkes bir insana gidiyor.

Kurallar, form cevaplarına karşı yapılan sade kontroller. Skor modeli yok,
prompt yok, CV ile ilan arasında benzerlik ölçümü yok.

## Ön elemede neden LLM'e yer vermezdim

Bütün gün LLM workflow'u kuruyorum ve bu ön elemede model yok. Bunu iki sebeple
savunurum, bir de çekincem var.

Hukuk, işe alımda yapay zekâyı ciddiye alıyor. AB Yapay Zekâ Yasası'nın
[Ek III'ü](https://artificialintelligenceact.eu/annex/3/), işe alım ya da seçim
için kullanılması amaçlanan yapay zekâ sistemlerini, özellikle iş
başvurularını analiz edip filtreleyenleri ve adayları değerlendirenleri,
yüksek riskli sayıyor. Türkiye'de
[6698 sayılı KVKK](https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6698&MevzuatTur=1&MevzuatTertip=5)
11. madde, verilerin münhasıran otomatik sistemlerle analiz edilmesiyle kişinin
aleyhine bir sonuç çıkmasına itiraz hakkı tanıyor. Avukat değilim, bu da hukuki
tavsiye değil. Ama açıklaması en kolay tasarımı seçmek için tek başına yeterli
bir sebep.

Bir kural tek cümleyle açıklanabiliyor. "Formda X yazdığı için elendin",
adayın anlayabileceği ve itiraz edebileceği bir cevap. "Model sana 0,41 verdi"
değil.

Çekincem şu: kurallar da otomatik. Kural tabanlı bir filtre de insanlar hakkında otomatik
karar veriyor; o yüzden kriterler yazılı olmalı, işe alım yöneticisiyle
üzerinde anlaşılmalı ve gözden geçirilebilmeli. Modeli dışarıda tutmak bir kara
kutuyu kaldırıyor, sorumluluğu kaldırmıyor.

## 2.219 başvurudan sonra bir insan hâlâ neyi okuyor

:::chart{caption="İki pozisyon için başvurular, sonuca göre, adet"}
| Sonuç | Başvuru |
|---|---|
| Kuralla elendi | 1165 |
| İnsana gitti | 1054 |
:::

2.219 başvurudan 1.165'i (%52) otomatik olarak elendi ve 1.150 ret e-postası
gönderildi. Kalan 1.054'ü bir insana ulaştı.

Başvuru başına 3-5 dakikadan, elenen yarı ~110-185 saatlik okuma demek. Bu bir
tahmin ve sadece okuma süresini sayıyor, kimsenin yazmak zorunda kalmadığı
e-postaları değil.

Hoşuma giden kısım: insanın önüne giden yığın hâlâ yarıya yakın. Ön eleme
yazılı kurallara takılanları ayıkladı, gerisini insanlar okudu.

## İlk günden yeniden kullanılabilir yapacağım parçalar

İki akışa da baştan başlasam bu parçaları hemen sub-workflow'a çekerdim.
Sub-workflow diğer workflow'lardan bir fonksiyon gibi çağrılıyor ve n8n
[seçili node'ları tek bir sub-workflow'a çevirebiliyor](https://docs.n8n.io/build/flow-logic/convert-to-sub-workflows/).
Kendi n8n örneklerini kuracaksan buradan başla:

- "Birine sor ve bekle": butonlu bir Slack mesajı at, dur, kararı döndür. Bir
  izin akışındaki iki onay adımı da bu şekilde.
- "Kaydı yaz": Airtable satırını oluştur ya da güncelle, olmazsa hatayı
  sessizce yutma.
- "Kişiye haber ver": durum mesajlarını biçimlendirip gönderen tek bir yer,
  böylece dil tutarlı kalıyor.
- "Webhook'u doğrula": başka hiçbir şey çalışmadan önce Tally'nin imzasını
  kontrol et.

İzin talepleri, :alba[kedinin]{coat=tabby say="16 saat uyku izni talep ediyorum."} fikri olan tek
workflow; gerçi hiç talep açmadı.

## Başlayan bir İK ekibine söyleyeceklerim

- İzin talepleriyle başla. Süreç belli, risk düşük. Bir talep bir saatte
  cevaplanınca insanlar da fark ediyor.
- Airtable'ı (ya da ne kullanıyorsan onu) tek doğru kaynak yap, Slack'i
  bildirim katmanı olarak gör.
- Karara kadar geçen süreyi ilk günden ölç. "Medyan ~1 saat, %74'ü 24 saat
  içinde" bana hiçbir geri bildirim formunun söyleyemeyeceği şeyi söyledi.
- Başvuruları adayın yüzüne söyleyebileceğin kurallarla ele, geçen her
  başvuruda bir insan olsun ve kriterleri yazıya dök.
- Hâlâ araç seçiyorsan seçenekleri
  [n8n, Zapier ve Make karşılaştırmasında](/tr/research/n8n-zapier-make-karsilastirma)
  anlattım.
