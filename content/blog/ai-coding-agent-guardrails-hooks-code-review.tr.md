---
key: ai-coding-agent-guardrails-hooks-code-review
slug: claude-code-hook-yapay-zeka-kod-inceleme
title: "Claude Code nedir, nasıl güvenli kullanılır? Dokuz hook, bir AI reviewer, 2.200+ PR"
subtitle: "Commit'lerimizin çoğunu agent'larla birlikte yazıp onlara main'e push, tablo silme ya da secret yazdırma izni vermemenin yolu."
date: 2026-12-16
category: Mühendislik
tags: ["#CODE", "#AGENTS", "#AI"]
read_time: 4 min
seo_title: "Claude Code nedir? Hook ve AI ile kod incelemesi"
seo_description: "Claude Code nedir ve ekipte nasıl güvenli kullanılır? 9 hook, yerel bir AI reviewer ve ~21.5K test ile 2.200+ PR'lık gerçek kurulum."
---

- Hook'lar tehlikeli agent işlemlerini çalışmadan durdurur.
- AI reviewer bulguları ayırır: blocker, fix, note.
- Testler de test edilir, her merge'i bir insan onaylar.

Claude Code, Anthropic'in agentic kodlama aracı: [resmî tanımıyla](https://code.claude.com/docs/en/overview) kod tabanını okuyor, dosyaları düzenliyor, komut çalıştırıyor ve geliştirme araçlarınla entegre oluyor.

Terminalde, IDE'de, masaüstü uygulamasında ve tarayıcıda çalışıyor. Ekipte güvenle kullanmak için etrafına hook'lar, yapay zekâ ile kod inceleme ve test kurman gerekiyor.

Bu yazı o çerçevenin bizdeki hâli. NativeMinds'ta co-lead'i olduğum Marketing OS reposunda sekiz ayda 2.200+ PR merge ettik, commit'lerin yaklaşık %68'i AI agent'larla birlikte yazıldı.

Şirkette Claude Code ve Agent SDK'ya geçişi ben yürüttüm, şirket çapındaki AI araç standartlarını da ben yazdım. Aşağıdakiler o hikâyenin guardrail tarafı.

## İnceleme darboğazı gerçek

Bu yılın iki anketi soruna rakam koyuyor.

[Sonar'ın geliştirici anketine](https://www.sonarsource.com/blog/state-of-code-developer-survey-report-the-current-reality-of-ai-coding/) (Ocak 2026) göre geliştiriciler commit ettikleri kodun %42'sinin AI ile üretildiğini ya da desteklendiğini söylüyor; %4'ü dışında hepsi bu koda tam güvenmiyor ve sadece %48'i commit'ten önce her seferinde kontrol ediyor.

[LeadDev'in AI Code Review Report 2026](https://leaddev.com/the-ai-code-review-report-2026/) raporunda (Kasım) katılımcıların %45'i teslimatı en çok yavaşlatan şeyin inceleme kapasitesi olduğunu söylüyor, incelediği AI kodunu tam anlayanların oranı ise %26.

:::chart{caption="2026 anketleri, katılımcı yüzdesi (1–3. satır Sonar, 4–5. satır LeadDev)"}
| Bulgu | Yüzde |
|---|---|
| AI ile üretilen koda tam güvenmiyor | 96 |
| AI kodunu commit'ten önce her seferinde kontrol ediyor | 48 |
| Commit edilen kodda AI payı | 42 |
| Teslimatı en çok yavaşlatan: inceleme kapasitesi | 45 |
| İncelediği AI kodunu tam anlıyor | 26 |
:::

Agent'lar insanların okuyabildiğinden hızlı yazıyor. İnceleme tamamen elle kalırsa kuyruğa dönüyor; atlarsan kimsenin anlamadığı kodu merge ediyorsun.

Otomatiğe bağlayabildiğim her kontrolü insan dikkati gerektirmeyen yere bağladım, insanı da karar anına sakladım.

## Döngümüz: plan, uygulama, üç inceleme, doğrulama, tek PR

Her iş aynı sırayla ilerliyor:

1. Plan: kod yazılmadan önce yazıya dökülüyor.
2. Uygulama: genelde bir agent yapıyor, ayrı bir branch'te.
3. Üç bağımsız inceleme.
4. Doğrulama: çalıştır, test et, çalıştığını göster.
5. Tek PR.

Son madde göründüğünden önemli. Kendi hâline bırakılan bir agent yol üstünde alakasız dört şeyi de keyifle düzeltiyor. Dört küçük PR okunur, tek büyük PR'a ise göz gezdirilir.

## Engelleyen dokuz hook, kaldıran sadece insan

[Claude Code hook'ları](https://code.claude.com/docs/en/hooks), agent'ın yaşam döngüsünde belli noktalarda otomatik çalışıyor.

Bir hook shell komutu, HTTP endpoint'i, MCP tool çağrısı, prompt ya da subagent olabiliyor.

`PreToolUse` hook'u tool çağrısını çalışmadan önce görüyor ve engelleyebiliyor: shell komutu exit 2 ile çıkarsa çağrı duruyor, stderr'e yazdığın mesaj da gerekçe olarak agent'a gösteriliyor.

Bizde dokuz tane var. Engelledikleri:

- main'e push
- force-push
- yıkıcı SQL
- secret yazdırma
- lint ve testler geçmeden push
- migration'ı onaylı tek komut dışında bir yolla çalıştırma

Engeli sadece bir insan kaldırabiliyor. Agent'ın pazarlık edebildiği kural, kural sayılmaz.

Ne kadar küçük olduklarını görmen için temsilî, minimal bir örnek. Bizim production dosyalarımızdan biri değil:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/no-force-push.sh"
          }
        ]
      }
    ]
  }
}
```

```bash
#!/bin/bash
# .claude/hooks/no-force-push.sh
cmd=$(jq -r '.tool_input.command // ""')
if echo "$cmd" | grep -Eq 'git push.*(--force|[[:space:]]-f([[:space:]]|$))'; then
  echo "Blocked: force-push needs a human." >&2
  exit 2
fi
exit 0
```

Dokümandan ciddiye aldığım iki not var. Çıktısız 0 ile çıkmak hiçbir şeyi *onaylamıyor*; hook'un bildireceği bir karar yok demek ve normal izin akışı devam ediyor.

Hook'lardaki `if` desen filtresi de best-effort; doküman kesin bir yasak için seni [permission kurallarına](https://code.claude.com/docs/en/permissions) yolluyor. Hook ikinci duvar, tek duvar değil.

Aynı fikrin repo yerine reklam hesabına dokunan tool'lara uygulanmış hâli [MCP nedir](/tr/research/mcp-nedir-model-context-protocol-rehberi) yazısının yönetişim bölümünde.

## Yerel bir AI reviewer: blocker, fix, note

Reviewer yerelde çalışıyor ve her PR'ı reponun yazılı standardına göre okuyor.

En dikkatli baktığı yerler, dikkatli her reviewer'ın bakacağı yerler: para harcayan ya da bütçe oynatan kod, güvenlik, veritabanı ve API'nin dışa açılması, yani değişikliğin dışarıdan neyi erişilebilir yaptığı.

Bulgular üç seviyede geliyor. Blocker merge'i durduruyor. Fix bu PR'da düzeltilmeli. Note ise insanın tartacağı bir şey.

Reviewer ne derse desin, insan onayı olmadan hiçbir PR merge olmuyor. Reviewer öneriyor, imzayı insan atıyor.

Üç seviyeyi her tasarım toplantısında savunurum. Her şeyi aynı ses tonuyla raporlayan bir reviewer'ı ekip daha çarşambadan dinlemeyi bırakır. Nadiren "blocker" diyen bir reviewer ise dediğinde dinleniyor.

:::play{kind=sort ask="Bulguları ayır: hangisi merge'i durdurur, hangisi bu PR'da düzelir, hangisi insanın kararı?"}
- Blocker
  - Config dosyasına canlı bir API anahtarı commit edilmiş

    Repoyu okuyabilen herkes anahtarı kullanabilir. Merge durur, anahtar yenilenir.
  - Bir endpoint, kimin sorduğuna bakmadan her müşterinin faturasını döndürüyor

    Değişiklik özel veriyi dışarıya açıyor. Merge durur.
- Fix
  - Bir hata mesajı yanlış form alanını söylüyor

    Açıkça yanlış, ama para, veri ya da erişim riski yok. Bu PR'da düzelt.
  - Yeni bir fonksiyon reponun yazılı isimlendirme kuralına uymuyor

    Standart açık, değişiklik küçük. Yeri bu PR.
- Note
  - Çalışan bu fonksiyon ikiye bölünse daha rahat okunabilir

    Bozuk bir şey yok, çiğnenen bir kural da yok. Bir insan tartar.
:::

Secret'lar ve harcama hem hook'larda hem reviewer'da bilerek var. Ücretli üretken AI API'leri çağıran bir kod tabanında sızan bir anahtar ya da unutulan bir limit doğrudan fatura demek.

Maliyet tarafının ayrı bir yazısı var: [yapay zekâ maliyet kontrolü](/tr/research/yapay-zeka-maliyet-kontrolu).

## Guardrail olarak testler: ~21.5K test ve 22/22 mutant

Agent testleri geçirir. Testlerin bir şey ifade edip etmediği ayrı bir soru, o yüzden testleri de test ediyoruz.

Repoda 1.545 dosyada ~21.5K test var. Sayı tek başına az şey kanıtlıyor, mutation testing'i bu yüzden çalıştırdık.

[Stryker dokümanı](https://stryker-mutator.io/docs/) bunu net anlatıyor: koda küçük bug'lar ("mutant") ekliyor ve testleri çalıştırıyor; bir test düşerse mutant öldürülmüş, bütün testler geçerse hayatta kalmış oluyor.

Bizim çalıştırmamızda test seti 22 mutantın 22'sini yakaladı.

Yirmi iki küçük bir örneklem; bunu bayrak gibi sallamak yerine açıkça söylüyorum. Bana söylediği şu: mutasyona uğrattığımız kodu koruyan testler, düşmeleri gerektiğinde düşüyor.

Bir agent'ın "her şey yeşil" demesine güvenmeden önce görmek istediğim şey bu.

## Skill'ler ve uzman agent'lar: repo standardı kod olarak

Wiki'deki kurallar unutuluyor. Agent'ın işi gelince yüklediği kurallar unutulmuyor.

35 proje [skill'imiz](https://code.claude.com/docs/en/skills) var: tekrar ettiğimiz işler için paketlenmiş prosedürler, örneğin migration'ı onaylı tek yoldan çalıştırmak. Bunlara ek olarak hafızası olan 9 uzman agent var.

AI reviewer da skill'lerin dayandığı repo standardına göre kontrol ediyor. Yani kodu yazan agent ile inceleyen agent aynı yazılı kural kitabına bakıyor. İki kişinin hafızası zamanla birbirinden kayardı.

Agent'ların kod yazdığı diğer yer gece. Bir triage agent'ı production hatalarını alıp inceliyor ve fix PR'ı açıyor; hataların çoğunun fix'i artık kimse uyanmadan hazır bekliyor.

Merge için yine bir insanın onayı şart. O hikâye [durable workflow yazısında](/tr/research/yapay-zeka-pipeline-durable-workflow).

## İlk kopyalayacağım şeyler

Bunu yeniden kursam şirket çapındaki AI araç standartlarını ilk gün yazardım. Sonra bu sırayla:

1. Önce geri dönüşü olmayan işler için hook'lar: main'e push, force-push, yıkıcı SQL, secret'lar. Dört küçük script.
2. Engeli kaldırmanın tek yolu insan. Yoksa hook sadece hız kesici.
3. Tek bir yazılı repo standardı; hem kodlayan agent hem reviewer ona bağlı.
4. Yapay zekâ ile kod incelemede üç bulgu seviyesi: blocker, fix, note.
5. Agent'tan "testler geçti" duymadan önce test setinin bir dilimine mutation testing.
6. Tek iş, tek PR. Kıt olan inceleme kapasitesi; onu küçük diff'lere harca.

Bunların hepsinin yaşadığı atölye [Artificer's Workshop](/tr/quests/artificers-workshop), bir tık ötede: :cmd[open workshop]. Bunu yazanın kim olduğunu merak ediyorsan: :cmd[whoami].
