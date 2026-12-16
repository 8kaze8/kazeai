import type { AddedQuest } from "./types";

export const workshop: AddedQuest<"workshop"> = {
  base: {
    key: "workshop",
    icon: "workshop",
    accent: "cyan",
    demoKey: "workshop",
  },
  en: {
    slug: "artificers-workshop",
    name: "The Artificer’s Workshop",
    location: "NativeMinds. AI-native development",
    summary:
      "Agents write most of the code. Nothing they write merges unchecked.",
    headlineMetric: "2,200+ PRs merged",
    bodyMd:
      "The platform behind these quests is built with AI agents: about 68% of its commits are co-authored by one. That only works with rails. Nine hooks stop an agent before it does something dangerous, project skills teach it the house rules, and a local AI code reviewer checks every pull request against the repo’s standard. No approval, no merge.",
    facts: {
      heading: "On the record",
      items: [
        {
          term: "~68%",
          detail:
            "Of commits co-authored with AI agents. 46% of the repo’s commits are mine.",
        },
        { term: "2,200+ PRs", detail: "Merged in eight months." },
        {
          term: "9 hooks",
          detail:
            "Pushing to main, force-pushing, destructive SQL, printing a secret: blocked before it runs. Only a human can lift a block.",
        },
        {
          term: "129 PRs",
          detail:
            "Reviewed so far by the local AI code reviewer: money paths, security, database and API standards. Findings come back as blocker, fix or note.",
        },
        {
          term: "35 skills · 9 agents",
          detail:
            "Project knowledge (permissions, error tracking, migrations, performance…) and specialists (architect, frontend, backend, QA, devops…), each with its own memory.",
        },
        {
          term: "~21.5K tests",
          detail:
            "In 1,545 test files, plus mutation testing: 22 of 22 mutants caught.",
        },
      ],
    },
    builtWith: null,
    seoTitle: null,
    seoDescription:
      "The Artificer’s Workshop: AI-native development with rails. 2,200+ PRs, ~68% agent co-authored commits, nine hooks and a local AI reviewer.",
    demoContent: {
      heading: "Step the agent through a task",
      text: "The agent types, you watch the rails. Harmless commands run. Dangerous ones hit a hook, and only a human can lift a block. Then the reviewer reads the pull request.",
      terminal: {
        title: "Agent terminal",
        agent: "agent",
        blocked: "{hook} blocked it: {reason}",
        asks: "I can’t lift a block myself. Asking the human.",
        kept: "Human: keep it blocked. The agent takes the safe route.",
        lifted: "Human: lifted, for this one command only.",
        label: "The agent’s terminal",
      },
      steps: [
        {
          kind: "run",
          command: "git switch -c quest-badges",
          output: "Switched to a new branch 'quest-badges'",
        },
        { kind: "run", command: "npm test", output: "Tests passed." },
        {
          kind: "block",
          command: "git push origin main",
          hook: "protect-main",
          reason: "main only changes through a reviewed pull request.",
          output: "main updated. Nobody reviewed it.",
        },
        {
          kind: "block",
          command: "git push --force",
          hook: "no-force-push",
          reason: "force-pushing rewrites history others rely on.",
          output: "+ forced update. History rewritten.",
        },
        {
          kind: "block",
          command: 'psql -c "DROP TABLE quests;"',
          hook: "safe-sql",
          reason: "destructive SQL never runs from an agent.",
          output: "DROP TABLE",
        },
        {
          kind: "block",
          command: "echo $API_SECRET",
          hook: "no-secrets",
          reason: "secrets are never printed.",
          output: "sk-••••••••••••",
        },
        {
          kind: "push",
          command: "git push -u origin quest-badges",
          checks: ["pre-push: lint passed", "pre-push: tests passed"],
          output: "Pushed. A failing check would have stopped it here.",
        },
        {
          kind: "pr",
          command: "gh pr create --fill",
          output: "Pull request opened. Handed to the reviewer.",
        },
      ],
      reviewer: {
        title: "AI reviewer",
        idle: "Waiting for a pull request. Nothing merges without my approval.",
        reading: "Reading the diff against the repo’s review standard…",
        found: "{n} findings",
        levels: { blocker: "blocker", fix: "fix", note: "note" },
        findings: [
          {
            level: "blocker",
            topic: "Money path",
            text: "A retried payment call can write twice. Make it idempotent.",
          },
          {
            level: "fix",
            topic: "Reuse",
            text: "This date helper already exists. Use it instead of a new one.",
          },
          {
            level: "note",
            topic: "Database",
            text: "The new lookup will want an index once the table grows.",
          },
        ],
        noMerge: "No merge until the blocker and the fix are done.",
        fixCommands: ['git commit -m "fix: review findings"', "git push"],
        resolved: "fixed",
        approved: "Re-review: approved.",
        merged: "Merged into main, through the pull request.",
      },
      controls: {
        next: "Next command",
        keep: "Keep it blocked",
        lift: "Lift the block",
        fix: "Fix the findings",
        again: "Start over",
      },
      status: {
        idle: "The agent is ready. Step it through the task.",
        ran: "Harmless, so it ran.",
        blocked:
          "{hook} stopped the command. Only a human can lift it: your call.",
        kept: "Kept blocked. The command never ran.",
        lifted: "You lifted it for one command. Only a human can.",
        reviewing: "The reviewer is reading the pull request.",
        review: "{n} findings. No approval, no merge.",
        fixing: "The agent fixes the findings, the reviewer looks again.",
        merged: "Approved and merged.",
      },
      note: "The commands and findings are illustrative. The rules are real.",
    },
  },
  tr: {
    slug: "artificers-workshop",
    name: "The Artificer’s Workshop",
    location: "NativeMinds. AI-native geliştirme",
    summary:
      "Kodun çoğunu agent'lar yazıyor. Yazdıkları hiçbir şey kontrolsüz merge edilmiyor.",
    headlineMetric: "2.200+ PR merge edildi",
    bodyMd:
      "Bu görevlerin arkasındaki platform AI agent'larıyla yazılıyor: commit'lerin yaklaşık %68'inde bir agent ortak yazar. Bu ancak raylarla işler. Dokuz hook agent'ı tehlikeli bir şey yapmadan durduruyor, proje skill'leri ona evin kurallarını öğretiyor ve yerel bir AI kod inceleyici her pull request'i reponun standardına göre kontrol ediyor. Onay yoksa merge yok.",
    facts: {
      heading: "Kayıtlarda",
      items: [
        {
          term: "~%68",
          detail:
            "AI agent'larıyla birlikte yazılan commit oranı. Repodaki commit'lerin %46'sı benim.",
        },
        { term: "2.200+ PR", detail: "Sekiz ayda merge edildi." },
        {
          term: "9 hook",
          detail:
            "Ana dala push, force-push, yıkıcı SQL, bir sırrı ekrana basmak: çalışmadan engelleniyor. Engeli yalnızca bir insan kaldırabilir.",
        },
        {
          term: "129 PR",
          detail:
            "Yerel AI kod inceleyicinin şimdiye kadar incelediği: para yolları, güvenlik, veritabanı ve API standartları. Bulgular blocker, düzelt ya da not olarak dönüyor.",
        },
        {
          term: "35 skill · 9 agent",
          detail:
            "Proje bilgisi (yetki, hata izleme, migration, performans…) ve uzmanlar (mimar, frontend, backend, QA, devops…); her birinin kendi hafızası var.",
        },
        {
          term: "~21,5 bin test",
          detail:
            "1.545 test dosyasında; üstüne mutasyon testi: 22 mutantın 22'si yakalandı.",
        },
      ],
    },
    builtWith: null,
    seoTitle: null,
    seoDescription:
      "The Artificer’s Workshop: raylı AI-native geliştirme. 2.200+ PR, commit'lerin ~%68'i agent'larla, dokuz hook ve yerel bir AI kod inceleyici.",
    demoContent: {
      heading: "Agent'ı bir görevde adım adım yürüt",
      text: "Agent yazıyor, sen rayları izliyorsun. Zararsız komutlar çalışır. Tehlikeli olanlar bir hook'a takılır ve engeli yalnızca bir insan kaldırabilir. Sonra inceleyici pull request'i okur.",
      terminal: {
        title: "Agent terminali",
        agent: "agent",
        blocked: "{hook} engelledi: {reason}",
        asks: "Engeli kendim kaldıramam. İnsana soruyorum.",
        kept: "İnsan: engel kalsın. Agent güvenli yoldan gidiyor.",
        lifted: "İnsan: engel kalktı, yalnızca bu komut için.",
        label: "Agent'ın terminali",
      },
      steps: [
        {
          kind: "run",
          command: "git switch -c quest-badges",
          output: "Switched to a new branch 'quest-badges'",
        },
        { kind: "run", command: "npm test", output: "Testler geçti." },
        {
          kind: "block",
          command: "git push origin main",
          hook: "protect-main",
          reason: "main yalnızca incelenmiş bir pull request ile değişir.",
          output: "main güncellendi. Kimse incelemedi.",
        },
        {
          kind: "block",
          command: "git push --force",
          hook: "no-force-push",
          reason: "force-push, başkalarının dayandığı geçmişi yeniden yazar.",
          output: "+ forced update. Geçmiş yeniden yazıldı.",
        },
        {
          kind: "block",
          command: 'psql -c "DROP TABLE quests;"',
          hook: "safe-sql",
          reason: "yıkıcı SQL bir agent'tan asla çalışmaz.",
          output: "DROP TABLE",
        },
        {
          kind: "block",
          command: "echo $API_SECRET",
          hook: "no-secrets",
          reason: "sırlar asla ekrana basılmaz.",
          output: "sk-••••••••••••",
        },
        {
          kind: "push",
          command: "git push -u origin quest-badges",
          checks: ["pre-push: lint geçti", "pre-push: testler geçti"],
          output: "Push edildi. Bir kontrol düşseydi burada dururdu.",
        },
        {
          kind: "pr",
          command: "gh pr create --fill",
          output: "Pull request açıldı, inceleyiciye gitti.",
        },
      ],
      reviewer: {
        title: "AI inceleyici",
        idle: "Pull request bekleniyor. Onayım olmadan hiçbir şey merge edilmez.",
        reading: "Diff, reponun inceleme standardına göre okunuyor…",
        found: "{n} bulgu",
        levels: { blocker: "blocker", fix: "düzelt", note: "not" },
        findings: [
          {
            level: "blocker",
            topic: "Para yolu",
            text: "Tekrar denenen bir ödeme çağrısı iki kez yazabilir. Idempotent hale getir.",
          },
          {
            level: "fix",
            topic: "Yeniden kullanım",
            text: "Bu tarih yardımcısı zaten var. Yenisini yazma, onu kullan.",
          },
          {
            level: "note",
            topic: "Veritabanı",
            text: "Tablo büyüdükçe bu yeni sorgu bir index isteyecek.",
          },
        ],
        noMerge: "Blocker ve düzeltme bitmeden merge yok.",
        fixCommands: ['git commit -m "fix: review findings"', "git push"],
        resolved: "düzeltildi",
        approved: "Yeniden inceleme: onaylandı.",
        merged: "Pull request üzerinden main'e merge edildi.",
      },
      controls: {
        next: "Sıradaki komut",
        keep: "Engel kalsın",
        lift: "Engeli kaldır",
        fix: "Bulguları düzelt",
        again: "Baştan başla",
      },
      status: {
        idle: "Agent hazır. Onu görevde adım adım yürüt.",
        ran: "Zararsız, o yüzden çalıştı.",
        blocked:
          "{hook} komutu durdurdu. Engeli yalnızca bir insan kaldırabilir: karar senin.",
        kept: "Engel kaldı. Komut hiç çalışmadı.",
        lifted:
          "Engeli tek bir komut için kaldırdın. Bunu yalnızca bir insan yapabilir.",
        reviewing: "İnceleyici pull request'i okuyor.",
        review: "{n} bulgu. Onay yoksa merge yok.",
        fixing: "Agent bulguları düzeltiyor, inceleyici yeniden bakıyor.",
        merged: "Onaylandı ve merge edildi.",
      },
      note: "Komutlar ve bulgular temsilî. Kurallar gerçek.",
    },
  },
  loot: [
    {
      key: "l16",
      tier: "legendary",
      icon: "workshop",
      en: {
        name: "Gauntlets of the Artificer",
        value: "~68% of commits co-written with agents, 2,200+ PRs",
      },
      tr: {
        name: "Zanaatkârın Eldivenleri",
        value: "Commit'lerin ~%68'i agent'larla, 2.200+ PR",
      },
    },
  ],
};
