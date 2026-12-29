---
key: hybrid-search-rag-production-lessons
slug: rag-nedir-hibrit-arama-destek-botu
title: "RAG nedir? Hibrit arama, bir destek botu ve bir yönetmelik asistanından öğrendiklerim"
subtitle: "Anahtar kelime araması artı pgvector, reciprocal rank fusion ile birleştirme, reranking ve LLM hakem. Nasıl kurdum, her adım nerede yetersiz kalıyor."
date: 2026-12-16
category: AI Agent'ları
tags: ["#RAG", "#AI", "#AGENTS"]
read_time: 5 min
seo_title: "RAG nedir? Hibrit arama ile gerçek bir destek botu"
seo_description: "RAG nedir, hibrit arama neden gerekir? pgvector, full-text arama, RRF, reranking ve LLM-as-a-judge ile production'daki bir müşteri destek botundan dersler."
---

- Kodu kelime araması bulur, anlamı vektör araması.
- İki listeyi RRF ile birleştir, sonra ilk 20'yi rerank et.
- Hiçbir parça iyi puan almıyorsa "bilmiyorum" de.

RAG (retrieval augmented generation), dil modeline soruyu sormadan önce kendi belgelerinden ilgili parçaları bulup prompt'a ekleme yöntemi.

Model kendi ezberinden değil, senin metninden cevap veriyor.

Hibrit arama da bu "ilgili parçaları bulma" adımını iki aramayla yapmak: anahtar kelime (full-text) araması ve vektör araması, sonra iki listeyi birleştirmek.

Sorularında ürün kodu, sipariş numarası ya da madde numarası varsa ihtiyacın olan şey bu.

İki kez kurdum. Çoklu agent'lı bir e-ticaret destek sistemi olan LeanBot, yanıt süresini 12 saatten 3 saniyenin altına indirdi ve LLM-as-a-judge QA ile 5 üzerinden 4,3 doğruluk aldı.

Mimario ise yapı yönetmelikleri üzerinde RAG yapıyor. İkisi de Supabase pgvector ve hibrit arama kullanıyor. Aşağıda parçaların nasıl birleştiğini ve keşke biri bana baştan söyleseydi dediğim uyarıları anlatıyorum.

## RAG nedir, bir dakikada

Bir dil modeli yalnızca eğitildiği veriyi ve prompt'a koyduğun şeyi bilir.

Retrieval augmented generation ikinci yolu sisteme oturtuyor: belgelerini parçalara (chunk) bölüyorsun, aranabilir biçimde saklıyorsun, soru geldiğinde en ilgili parçaları bulup soruyla birlikte modele veriyorsun.

Model senin metninden cevap veriyor, sen de kullanıcıya cevabın nereden geldiğini gösterebiliyorsun. Daha uzun bir giriş istersen [AWS'nin Türkçe RAG sayfası](https://aws.amazon.com/tr/what-is/retrieval-augmented-generation/) iyi bir başlangıç.

Parçaları saklamak için genelde bir vektör veritabanı kullanılıyor; ben ayrı bir servis yerine Postgres'in pgvector eklentisini kullanıyorum.

RAG'in bütün ilginç kısmı "en ilgili parçaları bul" adımında. Arama yanlış pasajı getirirse, dünyanın en iyi modeli yanlış konu hakkında akıcı bir cevap yazar.

## Neden yalnızca vektör araması yetmiyor

Vektör araması anlamı karşılaştırıyor. "Bunu nasıl geri gönderirim?" sorusu, kelimeler tutmasa bile iadelerle ilgili bir parçaya yakın düşüyor.

Embedding kullanmanın sebebi bu; farklı kelimelerle sorulan sorularda iyi de çalışıyor.

Kendi başına anlam taşımayan dizilerde ise zayıf; embedding'ler [birebir eşleşmeleri kaçırabiliyor](https://www.anthropic.com/research/contextual-retrieval).

Ürün kodu, sipariş numarası, "Madde 14, fıkra 3": embedding modeli için bunlar çoğunlukla gürültü ve tek hanesi farklı iki kod vektör uzayında neredeyse aynı yere düşebilir.

Anahtar kelime indeksi bunları birebir token olarak görüyor, istediğin de bu.

Destek soruları çoğu zaman ikisini birden içeriyor, "4417 numaralı siparişim nerede, mavi olandı" gibi. Yapı yönetmelikleri de madde atıflarıyla dolu.

LeanBot da Mimario da hibrit arama yapıyor. [pgvector README'si](https://github.com/pgvector/pgvector) de aynısını öneriyor: Postgres full-text aramasıyla birlikte kullan, sonuçları reciprocal rank fusion ya da bir cross-encoder ile birleştir.

:::play{kind=sort ask="Bu soru için hangi arama daha güvenli?"}
- Kelime araması
  - KX2041 parçasının kılavuzu nerede?

    Kodun karşılaştırılacak bir anlamı yok. Birebir eşleşmesi gerekiyor.
  - Madde 14, fıkra 3 ne diyor?

    Madde 15 bir embedding'e neredeyse aynı görünür. Belirleyici olan sayı.
  - E17 hatası ne demek?

    E17 ile E71 ayrı arızalar. İkisini yalnızca birebir eşleşme ayırır.
- Vektör araması
  - Lamba parça parça geldi, ne yapacağım?

    Yardım sayfasında "hasarlı ürün" yazıyor. Kelimeler farklı, anlam aynı.
  - Aldıktan sonra fikrimi değiştirebilir miyim?

    Politikada "iade" yazıyor. Soruda o kelime yok.
:::

## Postgres'te hibrit arama: pgvector, full-text ve RRF

Postgres iki aramayı tek sorguda yapabiliyor. Her chunk satırında bir embedding kolonu (pgvector) ve bir `tsvector` kolonu (full-text) oluyor.

Supabase'in [hibrit arama rehberinde](https://supabase.com/docs/guides/ai/hybrid-search) eksiksiz bir fonksiyon var. Fikrin özü düz SQL ile şöyle (temsilî, iki projeden birinden alınmış kod değil):

```sql
with semantic as (
  select id, row_number() over (order by embedding <=> $1) as rank
  from chunks
  order by embedding <=> $1
  limit 40
),
keyword as (
  select id, row_number() over (
    order by ts_rank_cd(fts, websearch_to_tsquery('simple', $2)) desc
  ) as rank
  from chunks
  where fts @@ websearch_to_tsquery('simple', $2)
  order by rank
  limit 40
)
select coalesce(s.id, k.id) as id,
  coalesce(1.0 / (60 + s.rank), 0) +
  coalesce(1.0 / (60 + k.rank), 0) as score
from semantic s
full outer join keyword k on s.id = k.id
order by score desc
limit 20;
```

`$1` sorunun embedding'i, `$2` ham soru. `<=>` pgvector'ün cosine mesafesi. `'simple'` konfigürasyonu [kelimeleri yalnızca küçük harfe çeviriyor](https://www.postgresql.org/docs/current/textsearch-dictionaries.html), kök bulma (stemming) yapmıyor; yani bir kod köküne indirilmiyor. Türkçe düz metin için Postgres'in `turkish` konfigürasyonunu da düşünebilirsin; ikisini ayrı `tsvector` kolonlarında tutmak da bir seçenek.

Birleştirme son `select`'te. Reciprocal rank fusion, [Cormack, Clarke ve Büttcher'in SIGIR 2009'daki kısa makalesinden](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf) geliyor: her belge, göründüğü her listede 1 / (k + sıra) puan alıyor ve bunlar toplanıyor.

Makale k = 60'ı bir pilot çalışmada sabitlemiş ve seçimin kritik olmadığını bulmuş. Supabase'in fonksiyonunda [varsayılan 50](https://supabase.com/docs/guides/ai/hybrid-search).

Sayıları hesaplayınca eğri, sandığından daha düz çıkıyor:

:::chart{caption="Sıraya göre RRF puan katkısı, k = 60, × 1000"}
| Tek listedeki sıra | Puan |
|---|---|
| 1 | 16.4 |
| 2 | 16.1 |
| 5 | 15.4 |
| 10 | 14.3 |
| 20 | 12.5 |
| 50 | 9.1 |
:::

Sadece bir aramada birinci gelen bir parça 16,4 alıyor. İki aramada da onuncu gelen parça 28,6 alıp kazanıyor. RRF tek bir güçlü sıralamadan çok iki aramanın uzlaşmasını ödüllendiriyor.

Destek soruları için genelde doğrusu bu; arkasından reranker gelmesinin sebebi de bu.

## Kısa listeyi yeniden sıralamak

Birleştirme sana fena olmayan bir ilk 20 veriyor. Reranker soruyu ve her adayı birlikte okuyup alakaya göre sıralıyor. İki aramanın da yanlış sebeple sevdiği parçayı böyle yakalıyorsun.

LeanBot bunun için [Cohere Rerank](https://docs.cohere.com/docs/rerank) kullandı.

Cohere rerank modellerini, metinleri verilen bir sorguya semantik alakaya göre sıralayan modeller olarak tanımlıyor; güncel Rerank 5 modelleri her belgeyi 0 ile 1 arasında kalibre edilmiş bir skorla döndürüyor.

Tüm tabloyu değil, birleştirilmiş kısa listeyi rerank et: tek bir Rerank 5 isteği [en fazla 10.000 belge alıyor](https://docs.cohere.com/docs/reranking-best-practices).

Ürün kayıtları gibi yapılandırılmış veriyi de [YAML metni olarak](https://docs.cohere.com/docs/rerank-overview) gönder.

Kalibre bir skor sana bir eşik de veriyor. Cohere, eşiğini kendi alanından [30–50 temsilî sorguyla bulmanı](https://docs.cohere.com/docs/reranking-best-practices) öneriyor.

Kısa listede hiçbir şey iyi puan almıyorsa dürüst cevap "bilmiyorum, seni bir insana aktarıyorum" olmalı, en az kötü parça üzerine kurulmuş kendinden emin bir paragraf değil.

## Yapay zeka müşteri destek botu: 12 saatten 3 saniyenin altına

[LeanBot](/tr/quests/leanbot), OBK Automation'da AI Product Manager'ken teslim ettiğim 11 yapay zeka otomasyon projesinden biriydi.

Stack: generative UI'lı bir Next.js ön yüz, agent'ları Gemini 2.5 Flash üzerinde yöneten n8n, arama için Supabase pgvector, Cohere reranking'li hibrit arama.

Yanıt süresi 12 saatten 3 saniyenin altına indi. Görev sayfasında iki zamanlayıcıyı yarıştırabileceğin bir demo var: :cmd[open leanbot]. Soldaki için yanına kitap al.

Bu sayı müşterinin ne kadar hızlı cevap aldığını ölçüyor. Cevabın doğru olup olmadığı ayrı bir soru, o da bir sonraki bölümün konusu.

Çoklu agent tarafı için savunacağım bir tasarım kuralı: her soru bir arama sorusu değil. "İade politikanız ne?" sorusunun cevabı belgelerde.

"Siparişim nerede?" ise canlı bir sistemde ve arama değil, tool çağrısı istiyor. Sipariş durumlarını embedding'e çevirdiğini fark edersen dur ve agent'a bir tool ver.

RAG ile tool'lar arasındaki çizgi bu; MCP gibi protokoller tool tarafında ve onları [MCP nedir](/tr/research/mcp-nedir-model-context-protocol-rehberi) yazısında anlattım.

Agent'ı neyin agent yaptığını merak ediyorsan [pazarlamada yapay zeka ajanları](/tr/research/pazarlamada-yapay-zeka-ajanlari) yazısına bakabilirsin.

## LLM-as-a-judge: 4,3/5 ne demek, ne demek değil

LeanBot'un cevapları LLM-as-a-judge QA ile puanlandı ve doğrulukta 5 üzerinden 4,3 aldı. Hakem model, yüzlerce cevabı puanlamanın pratik yolu. Ama o da bir model ve bir modelin huyları var.

Buradaki referans makale [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) (Zheng ve ark.).

GPT-4 gibi güçlü hakemlerin insan tercihleriyle %80'in üzerinde uyuştuğunu, yani insanların birbiriyle uyuştuğu seviyede olduğunu buluyor.

Aynı makale konum yanlılığını, uzunluk yanlılığını ve modelin kendi cevabını kayırmasını, ayrıca sınırlı akıl yürütme yeteneğini de belgeliyor.

Bu listeye bakınca ben şunları yapardım:

- Hakeme bir referans cevap ya da getirilen pasajı ver; kendi zevkine göre değil, bir şeye karşı puanlasın.
- Kendini kayırma yanlılığı yüzünden cevap veren modelden farklı bir modeli hakem yap.
- İki cevabı karşılaştırıyorsan karşılaştırmayı sırayı değiştirerek iki kez çalıştır.
- Bir örneklemi kendin oku. 4,3 ortalaması tek bir konuda toplanmış kendinden emin yanlış cevapları saklayabilir.

Yani 4,3/5 işe yarar bir sinyal. Ben her seferinde hakemin nasıl kurulduğuyla birlikte raporlardım.

## Aynı desen, başka alan: Mimario

[Mimario](/tr/quests/mimario), yapı yönetmelikleri için bir RAG asistanı: sade bir dille sor, yönetmeliğin geçerli kısmını al. Aynı temel (pgvector, hibrit arama), üstünde LangChain.

Yönetmelikler hibrit aramayı destekten daha çok zorluyor. Sorular bulanık ("bu koridor ne kadar geniş olabilir?"), cevaplar ise birebir maddelere bağlı.

Böyle bir alanda cevapla birlikte her zaman kaynak sayfayı döndürürdüm ki okuyan kontrol edebilsin. :cmd[open mimario] fikri 40 çizilmiş sayfalık bir rafta gösteriyor.

48 saatlik bir Google ideathon projesi olan [Medi AI](/tr/quests/medi-ai) da aynı ikiliyle kuruldu: model Gemini, etrafında LangChain. 48 saat, bu parçaları düşünmeden bağlayıp bağlayamadığını iyi test ediyor.

## Bir sonraki RAG projesine kopyalayacaklarım

- Hibritle başla. Anahtar kelime artı vektör, fazladan bir kolon ve bir CTE'ye mal oluyor.
- Birleştirmek için RRF kullan, k'yı ayarlamaya bir hafta harcama.
- Sadece kısa listeyi rerank et ve "bilmiyorum" deme kararını reranker skoruna bağla.
- Canlı veriyi (siparişler, hesaplar) vektör indeksine değil tool'lara yönlendir.
- LLM hakemle puanla, hakemin nasıl kurulduğunu yaz ve yine de bir örneklemi elle oku.
- Her cevapla birlikte kaynağı döndür.

Orkestrasyonu LeanBot gibi n8n'de kuruyorsan araç seçimi için [n8n, Zapier ve Make karşılaştırmasına](/tr/research/n8n-zapier-make-karsilastirma) bak.
