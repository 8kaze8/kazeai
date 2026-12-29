---
key: ai-slop-where-i-draw-the-line
slug: ai-slop-nedir-yapay-zeka-ile-cizgi
title: "Her gün yapay zeka ile üretiyorum. Çizgiyi şuradan çekiyorum"
subtitle: "AI slop, neyle yazıldığına bakmaksızın kimsenin sahiplenmediği iş. Commit'lerin ~%68'inin AI agent'larıyla birlikte yazıldığı bir platformda tuttuğum beş çizgi."
date: 2026-12-19
category: Mühendislik
tags: ["#AI", "#CODE", "#CREATIVE"]
read_time: 5 min
seo_title: "AI slop nedir? Yapay zeka ile çalışırken çizgim"
seo_description: "AI slop, yayına çıkmadan önce kimsenin okumadığı, kontrol etmediği iş. Commit'lerin ~%68'i AI ile yazılan bir platformda tuttuğum beş çizgi."
---

- AI slop, neyle yazılırsa yazılsın kimsenin sahiplenmediği iş.
- Hepsini oku, her bilgiyi kontrol et, sonra imzala.
- Para ve production'ın önünde duvar olur, kararı insan verir.

AI slop, kimsenin sahiplenmediği iş demek: göndermeden önce kimsenin okumadığı metin, kimsenin kontrol etmediği iddia. Bir modelin yazıp yazmadığı ayrı bir konu.

Lead engineer'larından biri olduğum platformda commit'lerin ~%68'i AI agent'larıyla birlikte yazılıyor ve bu oran beni hiç rahatsız etmiyor. Benim derdim, kimsenin altına imza atmayacağı bir şeyin yayına çıkması.

Otuz saniyen varsa, beş çizgim şunlar:

- Okumadığım şeyi göndermem.
- AI benim hakkımda bilgi uyduramaz.
- Tehlikeli işlemler bir tavsiyeye değil, bir duvara çarpar.
- AI yardım ettiyse bunu söylerim.
- Bir şeyin yayına çıkacağına bir insan karar verir.

Yazının geri kalanı nedenlerini, kanıtlarıyla anlatıyor.

## Bu ay internette aynı kavga üç kez çıktı

r/gamedev'de ["ya hep ya hiç" AI damgasının küçük indie geliştiricilere zarar verdiğini](https://www.reddit.com/r/gamedev/comments/1ynxxxb/the_all_or_nothing_ai_stigma_is_hurting_small/) savunan bir post, Aralık 2026 sonunda 1.300'den fazla upvote ve 750'den fazla yorum almıştı.

Yazarın derdi şu: on farklı şeyi tek bir "radyoaktif kelime"nin altına toplamışız.

r/webdev'de bir geliştirici, müşterinin site için geri bildirim olarak [16 sayfa AI slop gönderdiğini](https://www.reddit.com/r/webdev/comments/1ynz9t4/client_sent_us_16_pages_of_ai_slop_as_website/) yazdı. Dokümanı okuyup not almak dört saatini götürmüş.

LinkedIn'de ise herkes akışın ne kadarını makinelerin yazdığını tartışıyor.

GPTZero'nun tarayıcı eklentisi şubattan beri dokuz platformda 43 milyon gönderi taradı; şirket Haziran-Ekim 2026 için [şu oranları AI olarak işaretledi](https://gptzero.me/news/scrolling-through-ghosts):

:::chart{caption="AI olarak işaretlenen gönderiler, Haz–Eki 2026, % (GPTZero)"}
| Platform | İşaretlenen |
|---|---|
| LinkedIn | 41.6 |
| Facebook | 24.8 |
| X | 13.1 |
| YouTube | 5.1 |
| Reddit | 4.4 |
:::

Bu sayılara temkinli yaklaş. Sonuçta bir dedektörün tahmini, dedektörler de yanılır.

Aklımdan çıkmayan webdev hikâyesi oldu. Müşteri o on altı sayfayı okudu mu, bilmiyorum. Ama içinde ne olduğunu bulmak için dört saat harcayanın "gönder"e basan kişi olmadığını biliyorum.

## Çizgi 1: Okumadığım şeyi göndermem

Kuralın tamamı bu. Diğer dördü, aynı kuralın kılık değiştirmiş hali.

İş yerinde kodun büyük kısmını agent'lar yazıyor, o yüzden ilk okuyucu yerel bir AI kod inceleyicisi.

Her PR'ı repo'nun yazılı standardına göre okuyor: değişiklik çevresindeki kodla tutarlı mı, kod kaliteli mi, slop kokuyor mu. Bulguları blocker, fix ya da note olarak işaretliyor. Şimdiye kadar 129 PR inceledi.

Evet, AI'ın slop'unu yine bir AI yakalıyor. İşe yaramasının sebebi, yazılı bir standarda bağlı olması ve son sözün hiçbir zaman ona kalmaması. İnceleyici ne derse desin, hiçbir PR insan onayı olmadan merge olmuyor.

İnceleyici fikrini söylüyor, imzayı bir insan atıyor. Pipeline'ların ürettiği her kreatifi ve her dil versiyonunu yayına çıkmadan önce bir insan kontrol ediyor.

Okumak zaman alıyor, zaten mesele de bu. Bir şey benim okuma zamanıma değmiyorsa, seninkine de değmez. O thread'deki geliştirici, başkasının kestirmesinin bedelini dört saatle ödedi.

Bunun arkasındaki düzenin (hook'lar artı bir AI reviewer) ayrı bir yazısı var: [AI kodlama agent'ları için güvenlik bariyerleri](/tr/research/claude-code-hook-yapay-zeka-kod-inceleme). Ya da yaşadığı zindan odasını aç: :cmd[open workshop].

## Çizgi 2: AI benim hakkımda bilgi uyduramaz

Bu siteyi yeniden yaparken tasarım brief'ine Alba'nın siyah bir kedi olduğunu yazdım.

Tasarım agent'ı yüklediğim referans görsellere baktı ve kibarca itiraz etti: o :alba[beyaz göğüslü kahverengi tekir bir kedi]{coat=tabby say="Tekirim. Not al."}. Haklıydı. Detayı ben yoktan uydurmuştum.

Yani kural beni de bağlıyor. Bu sitede benimle ilgili her bilgi, kendi tuttuğum tek bir bilgi dosyasından geliyor. Sayılar başında "~" ile yazılıyor, çıplak "%68" yok.

Taslakta "X'i Y yüzünden seçtik" yazıyorsa ve dosyada böyle bir şey yoksa, o cümle siliniyor. Taslağı ben yazmış olsam bile.

Bir modelin boşluğu makul görünen bir şeyle doldurması, slop'un en ucuz türü. Çünkü okurken gayet doğal duruyor. Ancak konu sen olunca fark ediyorsun.

:::play{kind=spot ask="Bilgi dosyası: Mira'nın fırını, açılış 2021, günde ~40 ekmek, pazartesi kapalı. Hangi cümle silinmeli?"}
- [ ] Mira'nın fırını 2021'de açıldı.

  Yıl dosyada yazıyor. Kalıyor.
- [ ] Günde ~40 ekmek pişiriyor.

  Sayı dosyada var, "~" işareti de yerinde duruyor.
- [x] Mira pazartesileri çarşı sakin olduğu için kapatıyor.

  Dosyada gün var, sebep yok. "Olduğu için" kısmı sonradan doldurulmuş ve okurken doğal duruyor.
- [ ] Pazartesi günü oradan ekmek alamazsın.

  Kelimeler farklı, bilgi aynı: dosyada pazartesi kapalı yazıyor.
:::

## Çizgi 3: Tehlikeli işlemler bir tavsiyeye değil, bir duvara çarpar

Bazı işlemlerde hata pahalıya patlıyor. Main'e push, force-push ve yıkıcı SQL bunun bilinen örnekleri.

Bizim repoda bu tür işlemleri, agent'ın komutu çalışmadan önce hook'lar durduruyor ve engeli sadece bir insan kaldırabiliyor.

Agent'ın pazarlık edebildiği bir kural, olsa olsa bir öneridir. Agent ile production veritabanı arasında öneri istemiyorum.

"Ya hep ya hiç" diyenlerle kısmen burada anlaşıyorum. Bazı şeyler gerçekten "hiç" olmalı. Ben o çemberi kısa bir işlem listesinin etrafına çiziyorum, araç çemberin dışında kalıyor.

## Çizgi 4: AI yardım ettiyse bunu söylerim

Araştırmalar bu çizgiyi kolaylaştırmıyor.

647 kişiyle yapılan ön kayıtlı (pre-registered) bir çalışma, [Blissful (A)Ignorance](https://arxiv.org/abs/2501.15678v1), bir mesajın AI ile yazıldığı açıklanınca göndericiye dair izlenimin ciddi biçimde kötüleştiğini buldu.

AI kullanımı öne çıkarılmadığında ise okurlar hiç şüphelenmedi. Aynı çalışmada katılımcıların %46'sı son iki haftada mesaj yazmak için AI kullandığını söylüyor.

Yani dürüstlüğün bir bedeli var, en azından bugün. Ben yine de ödüyorum.

Benim işim AI ile bir şeyler inşa etmek. Aracı saklamak, marangozun testereyi saklaması gibi olurdu. Güven de ters yönde birikiyor: sakladığın şey ortaya çıktığı gün, önceki her işin şüpheyle yeniden okunur.

## Çizgi 5: Bir şeyin yayına çıkacağına bir insan karar verir

Agent'lar seçenek üretmekte iyi. Aralarından birini seçmek ise zevk işi ve zevk, devretmediğim kısım.

İş yerinde bu mecaz değil. Reklam kural motorumuz shadow mode'da çalışabiliyor: yapacağı işi yapmadan sadece logluyor.

Bir de kill-switch'i var. Bütçeye insanlar karar veriyor. Her reklam yayına alınmadan önce bir insan onayı bekliyor.

Bu sitede de esprilere ve D20'ye ben karar veriyorum, zarı atan kodun taslağını bir agent yazmış olsa bile. Zarın keyfini :cmd[roll d20] ile yoklayabilirsin.

## AI'ı seve seve kullandığım yerler

Yukarıdakilerin hiçbiri AI karşıtlığı değil. Ne kadar yaslandığıma göre kabaca sıraladığım "evet" listem:

- kodun ilk taslağı, sonra o kodun testleri
- araştırma özetleri, kaynakları kendim açtığım sürece
- çevirinin ilk hali, sonra bir insan onaylıyor
- bunun gibi yazıların yapısı ve redaksiyonu

Kayda geçsin: bu yazıdaki görüşler ve çizgiler benim. Claude yapıyı kurmama ve yazıyı düzenlememe yardım etti, ben de yayına girmeden önce her satırını okudum.

## Pazartesi uygulayabileceğin bir slop testi

AI'ın yardım ettiği bir şeyi göndermeden, paylaşmadan ya da merge etmeden önce kendine sor:

1. Hepsini okudum mu, yoksa sadece başını mı?
2. Benimle, ekibimle ya da sayılarımla ilgili her bilgi gösterebileceğim bir kaynağa mı dayanıyor?
3. Para ya da production'a dokunuyorsa bir duvar var mı, yoksa sadece iyi niyet mi?
4. Okur AI'ın yardım ettiğini bilse, bu bana uyar mı?
5. Altına imzamı atar mıyım?

Beş evet varsa, nasıl yapılmış olursa olsun slop değil. Tek bir hayır bile varsa, on dakika daha ayırmaya değer.

Bu kurala uyarken neler yaptığımı görmek istersen :cmd[quests] hepsini, paylaşmama izin verilen sayılarla birlikte listeliyor.
