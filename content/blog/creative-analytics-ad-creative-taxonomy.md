---
key: creative-analytics-ad-creative-taxonomy
slug: creative-analytics-ad-creative-taxonomy
title: "Creative analytics with a 565-tag taxonomy: what tagging every ad taught us"
subtitle: "Six super-layers, 14 layers, a nightly Gemini tagger that costs very little per video, and the discipline to read the results as correlations."
date: 2026-12-16
category: MarTech
tags: ["#ADS", "#CREATIVE", "#AI"]
read_time: 6 min
seo_title: "Creative Analytics: A 565-Tag Taxonomy for Ads"
seo_description: "Creative analytics on tens of thousands of tagged ads: a 565-tag taxonomy, nightly AI tagging with Gemini, winning combinations, and the caveats."
---

- Tag what is in each ad, then compare tags instead of single ads.
- Keep the tag list closed, and version it.
- A winning tag is a hint. Test it by changing one thing.

Creative analytics means describing every ad by what is in it (hook, format, visuals, message, audio) and then comparing performance across those descriptions instead of across individual ads.

Done well, it tells you which elements win, alone and together. We tag every creative on 14 layers from a 565-tag taxonomy, and the library is in the tens of thousands.

"Ad 4817 won" is a fact. It's also useless next week, when ad 4817 is fatigued and you need to make the next one.

## Why "which ad won" isn't enough after Andromeda

Meta's [Andromeda](https://engineering.fb.com/2024/12/02/production-engineering/meta-andromeda-advantage-automation-next-gen-personalized-ads-retrieval-engine/) is the machine-learning system it uses for retrieval in ad recommendation; at launch Meta reported a +6% recall improvement and +8% ads quality on selected segments.

In practice, as an [AdExchanger column](https://www.adexchanger.com/data-driven-thinking/what-metas-andromeda-update-actually-changes-and-what-it-doesnt/) puts it, creative now gets "picked up and exhausted with remarkable speed," and without concept-level diversity "creative variants become incremental tweaks that never materially change performance."

You need more creatives that genuinely differ, and you need to know which differences matter. At NativeMinds monthly creative output grew several-fold over the year, into the thousands a month.

At that volume nobody remembers what was in last month's winners, and the library keeps growing behind them. Someone has to read all of it, and it can't be a person.

## Designing the taxonomy: 6 super-layers, 14 layers, 565 tags

The structure is three levels deep: 6 super-layers group 14 layers, and the layers draw from a taxonomy of 565 tags. A hook layer, for example, answers "how does this ad open?"; the tags are the allowed answers.

I won't publish the full list, but the shape is easy to copy.

A public reference point is [Segwise's creative tag taxonomy](https://segwise.ai/blog/creative-tag-taxonomy), which groups tags into nine categories: hook, format and structure, CTA, visual style, audio, messaging and angle, offer, branding, and outcome and nomenclature.

If you're starting from zero, start with something like that and grow it.

Layers are questions and tags are answers. If you can't phrase a layer as a question a person could answer by watching the ad, it isn't a layer yet.

Keep the vocabulary closed. A tag either exists in the taxonomy or it doesn't, and "free-text vibe" fields are where analytics goes to die.

Group before you count. Nobody reads 565 tags as a chart; with super-layers a person looks at six things first and drills down after.

Rare tags are useful too. A tag on twelve creatives proves nothing statistically, but it tells the creative team an idea has barely been tried.

## Auto-tagging video with Gemini every night

A Gemini auto-tagger runs every night and tags the new creatives. Every call carries its cost, and per video that cost is small enough that nobody argues about running it on everything.

Video is the expensive input, and Gemini's [video understanding docs](https://aistudio.google.com/docs/video-understanding) explain why it's affordable anyway: short clips are sampled at 1 FPS, and a second of video costs roughly 100 tokens at the default low resolution (about 300 at high), audio included.

Ads are short. A 20-second ad is a small request:

:::chart{caption="Tokens for a 20-second ad, from Gemini's video docs"}
| Resolution | Tokens |
|---|---|
| Default, low (about 100 a second) | 2000 |
| High (about 300 a second) | 6000 |
:::

The pattern that keeps output usable is [structured output with the taxonomy as an enum](https://aistudio.google.com/docs/structured-output), a fixed list of allowed strings, so the model picks from tags that exist.

An illustrative schema for one layer (not our production schema):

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

The `evidence` field is for humans.

When someone disagrees with a tag, "the model said so" settles nothing; "the first frame shows the text 'Still reading at 2 am?'" does. :alba[Some of us are still awake at 2 am]{coat=tabby say="I'm always awake at 2 am."} for other reasons.

## Keeping tags consistent across tens of thousands of creatives

Consistency is the real work. Tens of thousands of creatives means more analyses than creatives, because things get re-read.

Taxonomies change, and when they do, an old tag and a new tag with the same name can stop meaning the same thing.

Rules I'd hold any tag set to at this size:

1. Version the taxonomy, and record the version on every analysis. Otherwise a chart quietly mixes two definitions of one tag.
2. Re-tag on purpose. When a layer changes, either re-run the old library or compare only within a version. Both work; mixing them silently doesn't.
3. Spot-check by tag. Pull twenty creatives with the same tag and watch them in a row; wrong tags stand out much faster than one ad at a time.
4. Run it nightly and keep it boring. A tagger that runs once for a big project goes stale.

## From tags to verdicts: which combinations win

Tags are only half the picture. The other half is a verdict on each creative, and our verdict engine re-scores every creative every 6 hours (more on that in [AI agents for marketing](/en/research/ai-agents-for-marketing)).

Join the two and you can ask which combinations of tags perform.

We measure which layers and combinations win against the average, on LTV4 ROAS, and the best DNA combinations clearly beat it. That gap is what the creative team plans around.

I trust combinations more than single tags.

A single tag measured across mixed products and placements can wash out, while two or three tags that keep showing up together in winners give a creative team something to act on.

The portfolio page is [Creative DNA](/en/quests/creative-dna), and :cmd[open dna] has a toy scanner that tags an ad drawn by code, plus all 565 tags as tiny squares you can run your cursor over.

## Reading a single-layer finding as a correlation

Single-layer findings are the tempting ones. Say the data shows one hook type trailing the others on win rate. Here is how I'd read that, as an illustrative case.

The caveat is part of the finding: it's a correlation, across mixed products, counting only creatives with a verdict.

Correlation, because that hook type may cluster in products or periods that were harder anyway. Mixed products, because an opening that works for one app may flop for another and the average hides it.

And only creatives with a verdict: ads that never got enough spend to be judged aren't in the sample, which is a selection effect.

What I take from a finding like that is "this hook deserves a proper test before we make more of it". Creative analytics produces hypotheses; testing turns them into decisions.

## Feeding DNA back into briefs

Tags pay off when they go back into the next brief.

A brief like "test a demo hook against our current statement hook for this product, both in 9:16" (an illustrative example) is one you can learn from, because the difference between the two creatives is the thing you're measuring.

:::play{kind=spot ask="Does a demo hook beat a statement hook? Pick the pair of ads that can tell you."}
- [ ] Demo hook with a discount · statement hook without one

  Two things changed. If the demo ad wins, it may be the discount.
- [ ] Demo hook in 9:16 · statement hook in 1:1

  The format changed too, so you can't say which one made the difference.
- [x] Demo hook · statement hook, same product, offer and format

  Only the hook differs, so a gap between the two points at the hook.
- [ ] Demo hook for a recipe app · statement hook for a running app

  The products differ. One of them may simply be easier to sell.
:::

The pieces sit next to each other in our system.

Briefs become creatives in the [video pipeline](/en/research/ai-video-ad-pipeline-storyboard-to-video), creatives go out through [automated ad launches with human approval](/en/research/automated-ad-launch-human-approval), the verdict engine scores them, and the nightly tagger reads what was made.

Competitor ads go through the same kind of reading in [The Scrying Pool](/en/quests/scrying-pool), and :cmd[open scrying] shows a toy version.

## If you start one this quarter

Write ten layers as questions before you write a single prompt, and give each a closed list of answers. Tag a few hundred creatives under a strict schema, watch twenty per tag, fix the taxonomy, bump the version.

Only then join it to performance, and publish every finding with its caveat in the same sentence. The tagger is cheap. Fooling yourself is the expensive part.
