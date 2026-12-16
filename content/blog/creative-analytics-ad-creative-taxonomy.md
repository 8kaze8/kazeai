---
key: creative-analytics-ad-creative-taxonomy
slug: creative-analytics-ad-creative-taxonomy
title: "Creative analytics with a 565-tag taxonomy: what ~74K tagged ads taught us"
subtitle: "Six super-layers, 14 layers, a nightly Gemini tagger at ~$0.07 a video, and the discipline to read the results as correlations."
date: 2026-12-16
category: MarTech
tags: ["#ADS", "#CREATIVE", "#AI"]
read_time: 5 min
seo_title: "Creative Analytics: A 565-Tag Taxonomy for Ads"
seo_description: "Creative analytics from ~74K tagged ads: a 565-tag taxonomy, AI tagging at ~$0.07 a video, combinations at ≈1.6–1.9× average ROAS, and the caveats."
---

Creative analytics means describing every ad by what is in it (hook, format, visuals, message, audio) and then comparing performance across those descriptions instead of across individual ads. Done well, it tells you which elements win, alone and together. We tag every creative on 14 layers from a 565-tag taxonomy, about 74K creatives so far.

"Ad 4817 won" is a fact. It's also useless next week, when ad 4817 is fatigued and you need to make the next one.

## Why "which ad won" isn't enough after Andromeda

Meta's [Andromeda](https://engineering.fb.com/2024/12/02/production-engineering/meta-andromeda-advantage-automation-next-gen-personalized-ads-retrieval-engine/) is the machine-learning system it uses for retrieval in ad recommendation; at launch Meta reported a +6% recall improvement and +8% ads quality on selected segments. In practice, as an [AdExchanger column](https://www.adexchanger.com/data-driven-thinking/what-metas-andromeda-update-actually-changes-and-what-it-doesnt/) puts it, creative now gets "picked up and exhausted with remarkable speed," and without concept-level diversity "creative variants become incremental tweaks that never materially change performance."

You need more creatives that genuinely differ, and you need to know which differences matter. At NativeMinds monthly creative output went from ~1,000 to 8,200 (November 2026 against the 12-month median, not like-for-like). At that volume nobody remembers what was in last month's winners. The library holds 73,874 creatives. Someone has to read them, and it can't be a person.

## Designing the taxonomy: 6 super-layers, 14 layers, 565 tags

The structure is three levels deep: 6 super-layers group 14 layers, and the layers draw from a taxonomy of 565 tags. A hook layer, for example, answers "how does this ad open?"; the tags are the allowed answers.

I won't publish the full list, but the shape is easy to copy. A public reference point is [Segwise's creative tag taxonomy](https://segwise.ai/blog/creative-tag-taxonomy), which groups tags into nine categories: hook, format and structure, CTA, visual style, audio, messaging and angle, offer, branding, and outcome and nomenclature. If you're starting from zero, start with something like that and grow it.

Layers are questions and tags are answers. If you can't phrase a layer as a question a person could answer by watching the ad, it isn't a layer yet.

Keep the vocabulary closed. A tag either exists in the taxonomy or it doesn't, and "free-text vibe" fields are where analytics goes to die.

Group before you count. Nobody reads 565 tags as a chart; with super-layers a person looks at six things first and drills down after.

Rare tags are useful too. A tag on twelve creatives proves nothing statistically, but it tells the creative team an idea has barely been tried.

## Auto-tagging video with Gemini at ~$0.07 per video

A Gemini auto-tagger runs every night and tags the new creatives. Cost: ~$0.07 per video.

Video is the expensive input, and Gemini's [video understanding docs](https://aistudio.google.com/docs/video-understanding) explain why it's affordable anyway: by default the model samples frames at 1 FPS, and a second of video costs roughly 300 tokens at default resolution (about 100 at low resolution), audio included. Ads are short. A 20-second ad is a small request.

The pattern that keeps output usable is structured output with the taxonomy as an enum, so the model can only pick tags that exist. An illustrative schema for one layer (not our production schema):

```json
{
  "type": "object",
  "properties": {
    "hook_type": {
      "type": "string",
      "enum": ["question", "statement", "demo", "testimonial", "other"]
    },
    "evidence": { "type": "string" }
  },
  "required": ["hook_type", "evidence"]
}
```

The `evidence` field is for humans. When someone disagrees with a tag, "the model said so" settles nothing; "the first frame shows the text 'Still reading at 2 am?'" does. :alba[Some of us are still awake at 2 am]{coat=tabby say="I'm always awake at 2 am."} for other reasons.

## Keeping tags consistent across ~74K creatives

Consistency is the real work. The numbers today: ~74K creatives, 94K+ analyses. Taxonomies change, and when they do, an old tag and a new tag with the same name can stop meaning the same thing.

Rules I'd hold any tag set to at this size:

1. Version the taxonomy, and record the version on every analysis. Otherwise a chart quietly mixes two definitions of one tag.
2. Re-tag on purpose. When a layer changes, either re-run the old library or compare only within a version. Both work; mixing them silently doesn't.
3. Spot-check by tag. Pull twenty creatives with the same tag and watch them in a row; wrong tags stand out much faster than one ad at a time.
4. Run it nightly and keep it boring. A tagger that runs once for a big project goes stale.

## From tags to verdicts: combinations at ≈1.6–1.9× average LTV4 ROAS

Tags are only half the picture. The other half is a verdict on each creative, and our verdict engine re-scores every creative every 6 hours (more on that in [AI agents for marketing](/en/research/ai-agents-for-marketing)).

Join the two and you can ask which combinations of tags perform. The best DNA combinations come in at ≈1.6–1.9× average LTV4 ROAS.

:::chart{caption="LTV4 ROAS relative to average (average = 1.0)"}
| Creatives | Relative ROAS |
|---|---|
| Average | 1.0 |
| Best DNA combinations, low end | 1.6 |
| Best DNA combinations, high end | 1.9 |
:::

I trust combinations more than single tags. A single tag measured across mixed products and placements can wash out, while two or three tags that keep showing up together in winners give a creative team something to act on.

The portfolio page is [Creative DNA](/en/quests/creative-dna), and :cmd[open dna] has a toy scanner that tags an ad drawn by code, plus all 565 tags as tiny squares you can run your cursor over.

## The question-hook finding, and why it's only a correlation

One single-layer finding: question hooks trail by ~15 points on win rate.

The caveat is part of the finding: it's a correlation, across mixed products, counting only creatives with a verdict.

Correlation, because question hooks may cluster in products or periods that were harder anyway. Mixed products, because a question that works for one app may flop for another and the average hides it. And only creatives with a verdict: ads that never got enough spend to be judged aren't in the sample, which is a selection effect.

What I take from it is "question hooks deserve a proper test before we make more of them". Creative analytics produces hypotheses; testing turns them into decisions.

## Feeding DNA back into briefs

Tags pay off when they go back into the next brief. A brief like "test a demo hook against our current statement hook for this product, both in 9:16" (an illustrative example) is one you can learn from, because the difference between the two creatives is the thing you're measuring.

The pieces sit next to each other in our system. Briefs become creatives in the [video pipeline](/en/research/ai-video-ad-pipeline-storyboard-to-video), creatives go out through [automated ad launches with human approval](/en/research/automated-ad-launch-human-approval), the verdict engine scores them, and the nightly tagger reads what was made. Competitor ads go through the same kind of reading in [The Scrying Pool](/en/quests/scrying-pool), and :cmd[open scrying] shows a toy version.

## If you start one this quarter

Write ten layers as questions before you write a single prompt, and give each a closed list of answers. Tag a few hundred creatives under a strict schema, watch twenty per tag, fix the taxonomy, bump the version. Only then join it to performance, and publish every finding with its caveat in the same sentence. The tagger is cheap. Fooling yourself is the expensive part.
