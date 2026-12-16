---
slug: portfolyomu-bir-yapay-zekaya-tasarlattim
title: "Portfolyomu Bir Yapay Zekâya Tasarlattım. Sonra Onunla Tartıştım."
subtitle: "KazeOS v2'yi bir tasarım agent'ı, slop'a karşı bir lint kuralı ve siyah olmayı reddeden bir kediyle yeniden kurdum."
date: 2026-12-15
category: Kreatif Teknoloji
tags: ["#AI", "#DESIGN", "#BUILD"]
read_time: 7 min
status: DRAFT — Kaze to review
---

Portfolyom on aydır el sürülmeden duruyordu. Aynı masaüstü, aynı sprite'lar,
aynı "yakında" havası. Ben de işte her gün yaptığım şeyi yaptım: problemi bir
agent'a verdim. Sonra bütün akşamı onunla tartışarak geçirdim ve işe yarayan
kısmın asıl o tartışmalar olduğu ortaya çıktı.

Bu da yapım günlüğü.

## Brief: önce güldür, sonra işe aldır

KazeOS baştan beri işi olan bir şakaydı: retro bir masaüstü işletim sistemi,
gezinirken atılan bir D20 ve ortalıkta dolaşan kedim Alba. v2'de Bruno Simon'ın
portfolyosundaki o hissi istedim, "dur, bununla oynamak istiyorum" anını. Ama
daha hafifini. Kimse CV'mi okumak için oyuncu ekran kartına muhtaç olmamalı.

Brief'in en üstüne, büyük harflerle iki kural yazdım:

1. **Sıfır sürtünme.** Hiçbir şey bir oyunun arkasına kilitlenmiyor. Görevler,
   Hakkımda, CV ve İletişim her zaman bir tık uzakta. Oyun bonus bir katman,
   asla bir kapı değil.
2. **AI slop yok.** Gradyanlı hero yok, glassmorphism kart ızgarası yok,
   "Merhaba, ben X 👋" yok. Yapay zekânın ürettiği diğer landing page'lere
   benziyorsa başarısız olmuştur.

## İlk tartışma: "three.js kullansana"

İlk içgüdüm three.js'ti. Akıcı 3D, fizik, Bruno Simon görünümü. Karar vermeden
önce onu alternatifleriyle, hislerle değil gerçek sayılarla karşılaştırmaya
kendimi zorladım. Ölçülmüş gzip'li bundle boyutları:

:::chart{caption="KB cinsinden gzip boyutu, doğrusal ölçek"}
| Kütüphane | gzip | Ne için |
|---|---|---|
| three.js | 181 KB | 3D render |
| + react-three-fiber | +56 KB | React bağlantıları |
| Rive runtime | 92 KB | state machine'li iskelet animasyonu |
| GSAP core | 27 KB | tweening |
| matter-js | 25 KB | 2D fizik |
| Rapier (2D, wasm) | 1.253 KB | fizik, ama bir portfolyo için çok ağır |
:::

Sonra v1'de asıl neyin yanlış olduğuna baktım. Animasyonlar hantal
hissettiriyordu, ama sebebi 2D olmaları değildi. Sebebi, Alba'nın saniyede 5
karelik bir sprite sheet olmasıydı. 3D'ye geçmek, bir kare hızı sorununu çözmek
için Blender'da bir kedi modelleyip rig'lemek demekti.

Tasarım agent'ı da kendi başına aynı sonuca vardı: Alba'yı **kodla çalışan bir
iskelet** olarak kurdu (yaylı bir omurga, yaylı bir kuyruk, imlecini takip eden
gözler) ve planına "three.js'e gerek yok" yazdı. Aynı kedi, aynı piksel
görünüm, ekranının yenileme hızında animasyon.

Not ettiğim ders: birinin adını andığı bir kütüphane bir *aday*dır, karar
değil.

## İkinci tartışma: agent beni uydururken yakaladı

Brief'te Alba'yı :alba["siyah bir kedi"]{coat=black} diye tanımlamıştım. Agent
yüklediğim referans sprite'lara baktı ve kibarca itiraz etti: görsellerde
**:alba[beyaz göğüslü, turkuaz tasmalı, kahverengi bir tekir]{coat=tabby}**
vardı. Ki doğrusu bu. Benim kedim bu. Hiçbir kaynağa dayanmayan bir detay
yazmıştım.

Küçük bir şey, ama tam da production'a kadar sızan türden. Artık bu sitedeki
her kişisel detay bir kaynaktan gelmek zorunda: bir dosyadan, bir fotoğraftan
ya da benim ağzımdan.

## Üçüncü tartışma: mobil konusunda yanılmışım

İlk turdan sonra mobil hataları bildirdim: taşan metinler, ortadan kaybolan
İletişim butonu. Agent bunları 390px'te reproduce edemediğini söyledi. Ben
emindim.

Haklı değildim. "Mobil" ekran görüntülerini headless Chrome ve
`--window-size=390,844` ile alıyordum. Masaüstü Chrome bir pencereyi aşağı
yukarı 500px'in altına küçültmüyor; yani sayfa 500px'te render ediliyor, benim
ekran görüntüm de onu kırpıyordu. Sahte taşma, sahte kayıp buton.

Gerçek mobil emülasyonu DevTools protokolünden geçer
(`mobile: true` ile `Emulation.setDeviceMetricsOverride`). Sonra iki sayıya
bakarsın: `innerWidth` ve `document.documentElement.scrollWidth`. Eşitlerse
hiçbir şey taşmıyordur. İkisi de 390'dı. Agent haklıydı, hata benim test
düzeneğimdeydi.

## "Slop değil"i ölçmek

"AI üretimi gibi görünmesin" bir zevk meselesi ve zevk meselelerini bir
makineye devretmek zor. Open Design, bu zevkin bir kısmını kurala döken bir
anti-slop linter'ıyla geliyor. Tasarım token'larının dışında duran ham
renkler ya da kimsenin referans veremediği bölümler gibi şeyleri işaretliyor.
Her prototip ondan geçti:

- İlk tur: üç yönden ikisi **temiz** çıktı; üçüncüsünde `:root` dışında 23 hex
  renk vardı.
- Final: bir versiyon **temiz**, diğerinde tek bir küçük not.

Zevkin yerini tutmuyor. Ama bir tasarımın "varsayılan"a kaymaya başladığı anı
yakalıyor.

## Nasıl gitti: üç yön, iki varyasyon, bir çılgın

- **1. tur** (yaklaşık 14 dakikalık agent zamanı): üç yön. *Alba ile oyna*
  (imlecin onun oyuncağı), *Keşfet ve loot topla* (metriklerin loot olarak
  düştüğü bir zindan haritası) ve *Dünyayı uyandır* (sessiz başlıyor, sen
  dokundukça uyanıyor).
- **2. tur**: Her birinden sevdiğim şeyleri tuttum. Alba'yı beslemek geri
  geldi. D20'ye kritik zarlar geldi: doğal 20 ayı bir tutulmaya çeviriyor,
  doğal 1 sahte bir kernel panic fırlatıyor. Görev pencereleri uzadı ve daha
  etkileşimli oldu. İki varyasyon istedim: biri sakin ve derli toplu, diğeri
  agent'ın **istediği kadar çılgınlaşabileceği** bir versiyon.
- **3. tur**: terminal kendi şovuna kavuştu.

**Çılgın** olanı seçtim. Ay dev bir D20. Mottomun harfleri tıklayınca
devriliyor. Bir çatı ve bir bodrum var.

## En çok eğlendiğim yer terminal

:cmd[/] yaz, Claude Code'daki gibi bir komut paleti açılıyor. Klasik terminal
oyuncak kutusundan bazı komutlar orada:

- :cmd[neofetch], Alba'nın kendi piksellerinden yapılmış bir ASCII logosuyla.
  `Kernel: cat`. `CPU: Product Brain`. `GPU: Developer Hands`.
- :cmd[sl], :cmd[ls] yazarken elin kayınca gelen tren. Bu sitede masaüstünü
  boydan boya geçiyor ve başlıktaki harfleri deviriyor.
- :cmd[donut], :cmd[matrix], :cmd[fire], :cmd[pipes], :cmd[aquarium] (balıklar
  Alba'dan kaçıyor), :cmd[figlet hi | lolcat].
- :cmd[hackkaze], hex dump'larında `purr.exe` yazan ve "mırr-wall aşılıyor"
  diye bir ilerleme çubuğu olan film usulü bir "hack".
  `SİMÜLASYON. Aşağıdaki her host, port ve parola uydurma.` diye açılıyor,
  çünkü öyle.

Bir de paletin içinde olmayan bir komut var. Onu senin bulman gerekiyor. Eşim
için; onun çizeceği gibi çizildi, çünkü kendisi mimar.

## Bunu yapacak herkese söyleyeceklerim

- **Agent'a gerçek içerik ver.** CV'm ve LinkedIn'im ilk gün içeri girdi. Lorem
  ipsum, lorem ipsum tasarım getirir.
- **Referans yükle.** Agent göremediği şeye saygı gösteremez. Alba'nın
  sprite'ları benim kendi hatamı düzeltti.
- **Başkasının PR'ıymış gibi doğrula.** Lint'le, aç, ölç, sonra ölçtüğün aleti
  de kontrol et.
- **Tartışmaları sakla.** Bu sitedeki iyi kararların çoğu bir anlaşmazlıktan
  çıktı: three.js'e karşı 5fps'lik bir sprite, siyah bir kediye karşı bir
  tekir, "taşıyor"a karşı "viewport'unu kontrol et."

Şu an gezdiğin site bunun sonucu. Terminalde :cmd[/] dene, gizli komutu
bulursan mimara bir merhaba de.
