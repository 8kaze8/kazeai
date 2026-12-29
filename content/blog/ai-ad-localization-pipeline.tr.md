---
key: ai-ad-localization-pipeline
slug: yapay-zeka-ile-reklam-yerellestirme
title: "Reklamı çevirmek işin kolay kısmı: bir yerelleştirme hattından notlar"
subtitle: "Bir reklam başka bir pazara geçerken neler değişiyor, görseli ve videoyu nasıl yeniden üretiyoruz, insan onayı nerede hâlâ şart."
date: 2026-12-16
category: Kreatif Teknoloji
tags: ["#LOCALIZATION", "#ADS", "#VIDEO", "#AI"]
read_time: 6 min
seo_title: "Yapay zeka ile reklam yerelleştirme nasıl yapılır"
seo_description: "Reklam yerelleştirme sahada nasıl işliyor: görsel dakikalar içinde, video bir saatin altında, her dil versiyonu insan onaylı. Neler değişiyor, neden?"
---

- Önce metin: sonraki her adım metnin son uzunluğuna bağlı.
- Karakter bütçesi sonradan kontrole değil, prompt'a girer.
- Her dil versiyonunu yayından önce bir insan onaylar.

Reklam yerelleştirme, bir reklamı başka bir pazar için yeniden üretmek demek. Metni çevirmek bunun küçük bir parçası. Görselin içine gömülü başlık, seslendirme, altyazı, kesmelerin zamanlaması ve CTA da değişiyor.

NativeMinds'ta bir yerelleştirme hattı kazanan kreatifleri birçok dile taşıyor ve her versiyonu yayından önce bir insan onaylıyor.

NativeMinds bir uygulama stüdyosu. En bilinen uygulaması kitUP'ın 37 milyonun üzerinde kullanıcısı var ve reklamlarımız 20'den fazla dilde dönüyor.

İngilizcede kazanan bir kreatif Portekizce, Almanca ya da Türkçe için de aday; yeter ki biri onu düzgünce yeniden üretsin.

Bu işi yapan hat [The Babel Gate](/tr/quests/babel-gate): :cmd[open babel] yazınca oyuncak bir reklamı kapıdan geçirip her versiyonu kendin onaylayabiliyorsun.

## Reklam yerelleştirmede çeviri en küçük adım

Çeviri aracı sana doğru bir cümle verir. Reklam daha fazlasını istiyor. Pazardan pazara neler değişiyor, kabaca en çok işi bozandan başlayarak:

- Görselin içindeki metin. Başlık bir string değil, piksel. Almanca başlık İngilizcesinden uzun olabiliyor, Türkçe noktalı ve noktasız i istiyor, Arapça sağdan sola akıyor. Bunlardan her biri, İngilizcede kusursuz duran bir layout'u dağıtabilir.
- Hook. İlk saniyedeki kelime oyunu ya da kafiye çeviriden nadiren sağ çıkıyor. Model satırı çevirmemeli, o pazar için yeniden yazmalı.
- Ses. Yeni seslendirmenin süresi farklı. Ya kesmeler kayıyor ya script kısalıyor.
- Altyazı ve ekrandaki yazılar. Sessiz oynayan bir reklamda mesajı taşıyan tek şey altyazı.
- CTA ve iddialar. "Ücretsiz dene"nin her dilde yerleşmiş bir söylenişi var, bazı iddialar da bazı pazarlarda farklı ifade istiyor.

Çeviri bu listede tek bir satır. Gerisi layout, ses ve zamanlama.

## Pipeline: beş aşama, bir onay

Sadeleştirirsek bir yerelleştirme hattı beş aşamadan oluşuyor:

1. Kaynak kreatif. Orijinal dosya, düzenlenebilir parçaları ayrı halde: arka plan, metin katmanları, seslendirme scripti. Elinde sadece düzleştirilmiş bir PNG varsa iş baştan zorlaşıyor.
2. Metin uyarlama. Bir LLM başlığı, altyazıyı ve scripti o pazar için yeniden yazıyor. Her metin kutusunun karakter bütçesini, markanın terim listesini ve tonunu ver. "Bunu çevir" dersen çeviri alırsın. "24 karakterlik alana, Brezilya Portekizcesi, samimi bir dille yeniden yaz" dersen reklam alırsın.
3. Görseli yeniden render etmek. Uyarlanan metin layout'a geri yerleşiyor, sonuç taşma kontrolünden geçiyor.
4. Ses. Yeni seslendirme, yeniden zamanlanan kesmeler, yeni altyazı.
5. Onay. Bir insan versiyona bakıp onaylıyor. Ondan önce hiçbir şey yayına çıkmıyor.

Aşamalardan çok sıra önemli. Metin en başta, çünkü sonraki her adım nihai metnin uzunluğuna bağlı. Onay en sonda; makinenin senin yerine yapamayacağı tek adım o.

## Görsel dakikalar içinde: layout'u bozmadan metin değiştirmek

Bizde bir görsel, onay dahil, dakikalar içinde yerelleşiyor. Hız isteyen herkese tavsiyem şu: sırf kelimeler değişecek diye bütün reklamı bir görsel modeline baştan çizdirme.

Görsele yeni metin koymanın iki yolu var. Şablondan yeniden render ederken metin bir katman: string'i değiştirip tekrar render ediyorsun, font, boşluk ve renkler tasarımcı nasıl bıraktıysa öyle kalıyor.

Sıkıcı bir yöntem ama varsayılanın bu olmalı.

Pikselleri bir modelle düzenlemek ise metin görselin parçası olduğunda işe yarıyor; elle çizilmiş bir başlık ya da fotoğraftaki bir tabela gibi. Kontrolü daha yavaş, hataları da daha yaratıcı.

Hangisini seçersen seç, sonucu insan görmeden önce kontrol et. Metin kutusu taşıyor mu, ölç.

Font o dilin bütün karakterlerini içeriyor mu, bak (eksik bir "ğ" boş kutu olarak çıkıyor ve reklam yayına girene kadar kimse fark etmiyor). Sağdan sola diller için layout'u çevir.

Bunlar ucuz kontroller, yakaladıkları her bozuk versiyon da reviewer'ın reddetmek zorunda kalmadığı bir versiyon.

## Video bir saatin altında: seslendirme, zamanlama, altyazı

Bir video bir saatin altında çıkıyor ve bu süreye onay da dahil. Yani hepsi işlem süresi değil; bir kısmı, versiyonun birinin bakmasını beklediği zaman.

Aslında iki tür video var ve ikisi çok farklı davranıyor.

Şablon video işin kolay tarafı. n8n üzerinde bir reklam videosu matrisi kurmuştum: ürün × dil × konsept × ses, 54 Creatomate şablonu, 33 ElevenLabs sesi ve 11 dil üzerinde, script uyarlamasını Claude yapıyordu.

Şablon varsa yerelleştirme kolay. Metin katmanları temiz render oluyor, yeni seslendirme yerine oturuyor, sahne süreleri sese göre ayarlanabiliyor. (O matrisin detayları [reklam videosu yazısında](/tr/research/yapay-zeka-ile-reklam-videosu-uretimi).)

Kaynak projesi olmayan bitmiş video ise zor olan. Elinde bir MP4, bir ses ve karelere gömülmüş yazılar var. Seslendirme tarafını yapay zeka araçları artık iyi hallediyor.

ElevenLabs'in [dubbing dokümantasyonu](https://elevenlabs.io/docs/overview/capabilities/dubbing) konuşmacıların otomatik ayrıldığını, her konuşmacının tonunun ve temposunun korunduğunu, v2.5 modelinde de zamanlamanın görüntüye kilitli kaldığını anlatıyor.

Aynı sayfa dublajlı videonun bir önizleme olduğunu, production için orijinal videonun ses kanalını değiştirmeyi öneriyor. O kısım tek bir FFmpeg komutu (dosya adları temsilî):

```bash
ffmpeg -i original.mp4 -i dub_pt-BR.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -shortest ad_pt-BR.mp4
```

Video akışı olduğu gibi kopyalanıyor, sadece ses değişiyor. Seslendirmenin çözmediği şey karelerdeki yazı.

Hook ilk saniyeye gömülüyse ya kaynak projeye, ya bir inpainting adımına, ya da üstünü kapatan bir altyazı bandına ihtiyacın var. Birine bir düzine dil sözü vermeden önce hangisi olacağına karar ver.

## İnsan nerede duruyor, ana dil kontrolü nerede şart

Bizde her dil versiyonu yayına çıkmadan önce bir insanın onayından geçiyor; yukarıdaki iki süre de bu onayı içeriyor. Kulağa yavaş geliyor ama pipeline'ın geri kalanı hızlı olabilsin diye böyle.

Reviewer'ı gramerle uğraştırmazdım. Bakması gereken dört şey var: hook çeviride öldüğü için doğru ama yavan kalan bir başlık, teknik olarak sığan ama ürünü sıkıştıran bir metin, enerjisi kurguya uymayan bir ses ve o pazarda farklı okunan bir iddia.

İlkini ve sonuncusunu, ana dili o dil olan biri herkesten iyi yakalıyor. Hacim yüksekse ana dil kontrolünü en çok bütçe dönen pazarlara ayır, uzun kuyruğu otomatik kontroller ve tek bir onaylayıcı halletsin.

## Çevirmeden önce karakterleri bütçele

:::chart{caption="Aynı CTA, dile göre karakter sayısı (temsili)"}
| Dil | Karakter |
|---|---|
| İngilizce: Try it free | 11 |
| Türkçe: Ücretsiz dene | 13 |
| Fransızca: Essai gratuit | 13 |
| Almanca: Kostenlos testen | 16 |
| Portekizce: Experimente grátis | 18 |
:::

Aynı buton, aynı anlam, ama en uzun versiyon İngilizcesinden epey uzun.

Bunu bir başlık, bir altyazı ve bir seslendirme scriptiyle çarp; karakter bütçesinin neden sonradan bir kontrol değil, doğrudan prompt'un içinde olması gerektiğini görürsün.

En çok yer isteyen dil de metinden metne değişiyor. Yukarıda Portekizceydi. Sıradaki butonda başka bir dil, o yüzden her metni ayrı bütçele.

:::play{kind=fit ask="Beş dil de sığana kadar butonu genişlet. Kaç karakter gerekiyor?"}
- EN: Learn more
- TR: Daha fazla bilgi
- DE: Mehr erfahren
- FR: En savoir plus
- PT: Saiba mais
:::

Benim baktığım kazanç versiyon sayısı değil. Zaten çalışan bir kreatifin, kendisi için yapılmamış bir pazarda adil bir şans bulup bulmadığı.

Daha fazla dil, iyi bir kreatife kazanmak için daha fazla şans veriyor; yerelleştirilmiş versiyonların performansını da diğer her kreatif gibi ölçüyoruz.

Böyle bir sonucu raporlarken çekinceyi aynı cümlede tut: önce/sonra karşılaştırması kontrollü bir test değil, yerelleştirmeye zaten kazananlar seçiliyorsa seçilimin kendisi bile sayıları iyi gösterir.

Bir kreatifin "super-winner" etiketini nasıl aldığı ayrı bir konu, onu [reklam kreatifi analizi yazısında](/tr/research/reklam-kreatif-analizi-creative-dna) anlattım.

Sıradaki soru versiyon başı maliyet. Dürüst cevap video modeline, retry'lara ve tuttuğun kayıtlara göre değişiyor. Bunu çağrı bazında nasıl takip ettiğimizi [yapay zeka maliyet kontrolü yazısı](/tr/research/yapay-zeka-maliyet-kontrolu) anlatıyor.

## Platform araçları mı, kendi pipeline'ın mı?

Bu yazıyı yazdığım Aralık 2026 itibarıyla platform araçları işin bir kısmını senin yerine yapıyor.

Google Ads'te [Asset Studio yardım sayfası](https://support.google.com/google-ads/answer/16456563) videoya seslendirme ekleyen, kendin kullanabildiğin bir araç listeliyor. Dublajdan ya da çeviriden söz etmiyor.

ElevenLabs daha ileri gidiyor. Haziran 2026'da [Ads Engine](https://elevenlabs.io/blog/introducing-ads-engine-in-elevencreative)'i çıkardı: reklam hesaplarına bağlanıyor, metni çeviriyor, üstündeki yazılar dahil görselleri uyarlıyor, videoyu seslendiriyor ve isteğe bağlı bir onay adımı sunuyor.

[Ürün sayfası](https://elevenlabs.io/ads-engine) artık Google, Meta, LinkedIn ve TikTok'u sayıyor, videoya gömülü altyazıları da çevirileriyle değiştirdiğini söylüyor.

Tek bir ağda bir avuç kampanya yönetiyorsan oradan başla. Bakman gereken kod daha az.

Biz kendi hattımızı çalıştırıyoruz, sebepleri de bize özel.

Kreatiflerimiz zaten kendi pipeline'larımızdan çıkıyor, yani düzenlenebilir kaynak elimizde; onay da Meta ve TikTok için kendi lansman akışımızın içinde duruyor.

Bunların hiçbiri sana uymuyorsa platform aracı muhtemelen daha mantıklı.

## Yerelleştirme hattı kuracak birine söyleyeceklerim

Kaynağı düzenlenebilir tut: katmanlar, scriptler, şablonlar. Yerelleştirme derdinin çoğu düzleştirilmiş bir dosyadan çıkıyor.

Metni "çevir" diyerek değil, karakter bütçesine göre uyarla; ucuz kontrolleri de (taşma, karakter seti, yazı yönü, ses süresi) insan bakmadan önce koştur.

İnsanı en sona koy. Hızı güvenli kılan o.

Kazançları da çekinceleriyle raporla. "Arttı" ile "kontrollü bir test değildi" aynı cümlede durmalı.

Yerelleştirme hattı daha büyük bir fabrikanın tek odası. Gerisini :cmd[open forge] gösteriyor. Binlerce reklam hakkında okumak yerine bir tane yapmak istersen: :cmd[forge].
