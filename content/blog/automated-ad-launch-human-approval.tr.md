---
key: automated-ad-launch-human-approval
slug: insan-onayli-reklam-otomasyonu
title: "İnsan onaylı reklam otomasyonu: on binlerce reklamı bir kapı zincirinden geçirerek yayına aldık"
subtitle: "Bir plan, kişiye bağlı bir onay kodu, art arda dizilmiş kapılar ve doğrulayamadığı anda duran bir lansman."
date: 2026-12-16
category: MarTech
tags: ["#ADS", "#AUTOMATION", "#WORKFLOWS"]
read_time: 5 min
seo_title: "İnsan onaylı reklam otomasyonu nasıl kurulur"
seo_description: "Meta ve TikTok'ta insan onaylı reklam otomasyonu: süreli onay kodları, kapı zinciri, doğrulanamayan adımda duran lansman. Lansman başına dakikalar."
---

- Planı bir insan, süresi dolan bir kodla onaylıyor.
- Tek kapı hayır derse reklam hesabında hiçbir şey açılmıyor.
- Sistem bir bağlantıyı doğrulayamazsa lansman duruyor.

Lansman tarafında reklam otomasyonu şu demek: sistem bir plan çıkarıyor (kampanyalar, reklam setleri, kreatifler, bütçe), bir insan onaylıyor, sonra her şey Meta ve TikTok API'leri üzerinden, her adımda kontrol edilerek kuruluyor.

Bizimki Mayıs 2026'dan bu yana Meta ve TikTok'ta on binlerce reklamı yayına aldı. Bir lansman, onay dahil birkaç dakika sürüyor ve sistem doğrulayamadığı her şeyde lansmanı durduruyor.

Hız insanı aradan çıkarmaktan gelmiyor. Tıklamayı aradan çıkarmaktan geliyor.

## Sorun: kreatif hacmi elle yüklemeyi geçti

NativeMinds'ta, en bilineni kitUP olan bir uygulama portföyü için 20'den fazla dilde reklam üretiyoruz. Aylık kreatif sayısı bir yıl içinde birkaç katına çıktı; elle lansman çok daha önce ölçeklenemez hâle gelmişti.

Ayda binlerce kreatifi elle yükleyip her birini doğru reklam hesabına koyan, isimlendirme kuralını her seferinde doğru kopyalayan ve bütçeyi her seferinde doğru giren kimse yok.

İnsan yorulur. Yorgun insan yanlış bütçeyi yapıştırır.

Meta da aynı yöne itiyor. [2025 ilk çeyrek kazanç toplantısında](https://s21.q4cdn.com/399680738/files/doc_financials/2025/q1/Transcripts/META-Q1-2025-Earnings-Call-Transcript-1.pdf) anlattığı hedef şu: işletme amacını ve sonuç başına ne ödeyeceğini söylesin, gerisini Meta yapsın.

Lansman tarafının da bu hacme yetişmesi, yetişirken de güvenli kalması gerekiyor.

## Lansmandan önce plan

Her lansman bir plan olarak başlıyor. Plan hiçbir reklam hesabında hiçbir şey açmıyor. Sistemin yazdığı, bir insanın okuduğu bir belge.

Bir lansman planında onaylayan kişinin görmesi gerektiğini düşündüklerim:

- hangi platform ve reklam hesabı, hangi kampanya ve reklam setleri açılacak
- hangi kreatif nereye gidiyor, isimleriyle, ki yanlış dosya yayına çıkmadan fark edilsin
- bütçe ve altında durduğu limit
- yarıda bir şey patlarsa ne olacağı

[AWS Agentic AI Lens](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentsec04-bp02.html), insan incelemesinde "yetersiz bağlam"ı bir anti-pattern olarak sayıyor: inceleyen kişi sadece önerilen aksiyonu görürse onay bir formaliteye dönüşür. Plan, birine log okutmadan bağlam vermenin yolu.

## Kişiye bağlı, süreli onay kodları

Plan hazır olunca bir insan onu bir kodla onaylıyor. Kodun iki özelliği var.

Birincisi kişiye bağlı olması. Kod onaylayan kişiye ait, yani her lansmanın üzerinde bir isim var. Altı hafta sonra biri "bunu kim yayına aldı?" diye sorduğunda cevap "sistem" olmuyor.

İkincisi süresinin dolması. Pazartesi günkü plana verilen onay perşembe hâlâ geçerli olmamalı; arada bütçe ya da kreatifler değişmiş olabilir. Süre kısa olunca eskimiş plan yeniden onaya düşüyor.

Lansman sohbetten başladığında ikisi de iki kat önemli. Lansmanlarımızın azımsanmayacak bir kısmı biri Claude ile konuşarak başlıyor ve aynı onay adımı orada da geçerli.

O tarafı [Claude ve MCP ile Meta ve TikTok reklam yönetimi](/tr/research/claude-mcp-ile-meta-tiktok-reklam-yonetimi) yazısında anlattım.

## Art arda dizilmiş kapılar

Onaydan sonra lansman bir kapı zincirinden sırayla geçiyor: yetki, imza, tek kullanımlık kod ve birkaç tane daha. Kabaca yetki kontrolü, bu kişinin bu hesaba lansman yapıp yapamayacağına bakıyor.

İmza, lansmanı onaylanan planın birebir kendisine bağlıyor; değiştirilmiş bir plan eski onayla geçemiyor. Tek kullanımlık kod da ikinci kez kullanılamıyor.

Liste bize özel. Başka bir sisteme kopyalayacağım şey şekli. Kapılar sırayla çalışıyor: 3. kapı geçemediyse 4. kapı hiç çalışmıyor, "çoğu geçti" diye bir durum yok.

Karar veremeyen kapı, mesela API zaman aşımına uğradığı ya da veri eksik olduğu için, geçemedi sayılıyor.

Hepsi de ilk yazma işleminden önce oluyor: kapılar ve doğrulama bitmeden reklam hesabında hiçbir şey açılmıyor.

Desenin sadeleştirilmiş, temsilî bir taslağı (production kodumuz değil):

```ts
type Gate = { name: string; check: (p: Plan) => Promise<boolean> };

async function runGates(plan: Plan, gates: Gate[]) {
  for (const gate of gates) {
    let ok = false;
    try {
      ok = await gate.check(plan);
    } catch {
      ok = false; // karar veremiyorsa: hayır
    }
    if (!ok) throw new Error(`Lansman şu kapıda durdu: ${gate.name}`);
  }
}
```

`false` döndüren o `catch`, bütün felsefenin tek satırlık hâli. Geçmen gerektiğini kanıtlayamıyorsan, you shall not pass.

:::play{kind=sort ask="Kapı bu lansmanı geçirir mi, durdurur mu?"}
- Geçer
  - Onaylayan kişinin bu hesapta lansman yetkisi var

    Yetki kapısının cevabı net bir evet, sıradaki kapı çalışıyor.
  - Plan, onaylanan planla birebir aynı

    İmza planla eşleşiyor, onay hâlâ geçerli.
- Durur
  - Yetki kontrolü zaman aşımına uğradı

    Kapı karar veremiyor. Karar veremiyorsa cevap hayır.
  - Onaydan sonra bir bütçe değişti

    İmza eski plana ait. Yeni planın kendi onayı gerekiyor.
  - Tek kullanımlık kod daha önce kullanıldı

    Kod bir kez çalışıyor. İkinci lansman yeni kod istiyor.
:::

## Doğrulama: eksik reklam boyutlarını otomatik üretmek

Doğrulama, bir şey açılmadan önce kreatiflere bakıyor. Tipik sorun sıkıcı: diyelim kreatifin 1:1 hâli var, yerleşim 9:16 istiyor. İnsan fark eder, iç çeker, gidip yeniden boyutlandırır.

Bizim doğrulama adımı eksik boyutları kendisi üretiyor. Kreatif pipeline'ı ile lansman pipeline'ı burada buluşuyor; ikisini tek sistem gibi düşünmemin sebebi de bu.

[The Creative Factory](/tr/quests/creative-factory) kreatifleri üretiyor, lansman tarafı her birini gideceği yere uyduruyor.

On binlerce reklam hakkında okumak yerine bir tane yapmak istersen :cmd[forge] terminalde oyuncak bir versiyonunu açıyor.

## Kademeli bütçe limitleri ve fail-closed kreatif→reklam bağlama

Bir şey ancak doğrulamadan sonra açılıyor: kampanya ve reklam setleri, kademeli bir bütçe limitinin altında. Kademeli olması, küçük bir testle büyük bir ölçeklemenin aynı tavanı paylaşmaması demek.

Aşağıdaki sayılar şekli göstermek için uyduruldu, bizim ayarlarımız değil:

:::chart{caption="Kademeli bütçe limitleri, kademe başına göreli tavan (temsili)"}
| Kademe | Göreli limit |
|---|---|
| Yeni kreatif testi | 1 |
| Doğrulanmış kazanan | 5 |
| Ölçekleme | 25 |
:::

Bütçe yine insanın kararı; limitin işi, uygulananın gerçekten o karar olmasını garanti etmek.

Son adım her kreatifi reklamına bağlıyor. Sistem bir kreatif→reklam bağlantısını doğrulayamazsa duruyor, o reklamı atlayıp devam etmiyor.

Sessizce yarım kalan lansman, gürültüyle patlayandan kötü; kimsenin fark etmediği yarı para harcamaya devam ediyor.

Yayın akışının kendisi de Marketing OS'teki her pipeline gibi Vercel Workflow üzerinde çalışan bir durable workflow; çökmeden sonra baştan değil, bitmiş son adımdan devam ediyor.

Bunun ayrı bir yazısı var: [yapay zeka pipeline'ları için durable workflow](/tr/research/yapay-zeka-pipeline-durable-workflow). Yazdığı iki API: [Meta Marketing API](https://developers.facebook.com/docs/marketing-api/) ve [TikTok API for Business](https://business-api.tiktok.com/portal/docs).

## Mayıs–Aralık 2026 sonuçları

Meta ve TikTok'ta, binlerce reklam setine yayılan on binlerce reklam otomatik yayına çıktı. Bir lansman, insan onayı dahil birkaç dakika sürüyor.

Gerçekten test edilen kreatif sayısı da öncekinin birkaç katına çıktı.

Benim için önemli olan sonuncusu. Yüklenip hiç harcama almayan kreatif sana hiçbir şey öğretmez; bir lansman sistemi için dürüst metrik "test edilen".

Hacimle övünmek kolay; bütçenin gerçekten bir şey öğrendiği yer test edilen kreatifler.

Akışı oyuncak hâliyle görmek için :cmd[open catapult] küçük bir lansmanı plan, kapılar, doğrulama ve açılış adımlarından geçiriyor ve nerede durduğunu gösteriyor. Portfolyo sayfası: [The C'ad'apult](/tr/quests/cadapult).

## Sınırlar ve bugün farklı yapacaklarım

Daha çok kreatif kendiliğinden daha iyi demek değil. [AdExchanger'daki Andromeda yazısı](https://www.adexchanger.com/data-driven-thinking/what-metas-andromeda-update-actually-changes-and-what-it-doesnt/), kreatif arzı bütçeyi çok aştığında öğrenmenin yavaşladığını ve dağıtımın parçalandığını söylüyor.

Hızlı bir lansman sistemi bu hatayı büyük ölçekte yapmayı kolaylaştırıyor. Lansman sistemi test etmeyi ucuzlatmalı; neyin test edilmeye değer olduğuna yine biri karar vermeli. [Reklam kreatifi analizi](/tr/research/reklam-kreatif-analizi-creative-dna) burada devreye giriyor.

Darboğaz insan, bilerek. O birkaç dakikaya onay dahil; onaylar birikirse lansmanlar bekliyor. Bunu alternatifine tercih ederim, ama o zaman onayın hızlı okunabilmesi gerekiyor ve yük yine plana biniyor.

Limit fazla harcamayı durdurur. Kampanyanın kötü bir fikir olduğunu söylemez. Üretim tarafındaki harcama takibi ve limitler ayrı bir dert, [yapay zeka maliyet kontrolü](/tr/research/yapay-zeka-maliyet-kontrolu) yazısında.

Baştan başlasam doğrulama adımını ve fail-closed kuralını mutlu yoldan önce kurardım. Hiçbir şey ters gitmediğinde her lansman aracı demoda iyi görünür.

## Pazartesi ilk ne yapardım

Mevcut lansman checklist'ini aç ve API'ye ilk yazma isteğinden önce makinenin kontrol edebileceği her maddeyi işaretle. Bunlar senin kapıların. Her biri karar veremediğinde "hayır" desin.

İsimleri ve bütçeleriyle planı, süresi dolan bir kodla onaylayacak tek bir kişinin önüne koy. Gerisi tesisat. Lansmanın etrafındaki diğer agent'lar için: [pazarlamada yapay zeka ajanları](/tr/research/pazarlamada-yapay-zeka-ajanlari).
