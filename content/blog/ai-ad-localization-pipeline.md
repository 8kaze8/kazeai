---
key: ai-ad-localization-pipeline
slug: ai-ad-localization-pipeline
title: "Translating the ad is the easy part: notes from a production localization line"
subtitle: "What changes when an ad moves to another market, how we remake images and video for it, and where a human still has to say yes."
date: 2026-12-16
category: Creative Technology
tags: ["#LOCALIZATION", "#ADS", "#VIDEO", "#AI"]
read_time: 7 min
seo_title: "AI ad localization: images, video, human approval"
seo_description: "AI ad localization in production: images remade in minutes, video in under an hour, every language version approved by a human. What changes and why."
---

- Copy first: every later step depends on the final text length.
- Put the character budget in the prompt, not in a check afterwards.
- A person approves every language version before it ships.

AI ad localization means remaking an ad for another market.

Translating the copy is a small part of it: the headline baked into the image changes, and so do the voiceover, the subtitles, the timing of the cuts and the call to action.

At NativeMinds a localization line remakes winning creatives into many language versions, and a person approves every one before it ships.

NativeMinds is an app studio, and its best known app, kitUP, has more than 37 million users. We advertise in 20+ languages.

A creative that wins in English is a candidate for Portuguese, German and Turkish too, but only if someone remakes it properly.

The line that does this is [The Babel Gate](/en/quests/babel-gate): :cmd[open babel] lets you send a toy ad through it and approve each version yourself.

## Translation is the smallest part of ad localization

A translation tool gives you a correct sentence. An ad needs more. What changes per market, roughly in the order it breaks things:

- Text inside the image. The headline is pixels, not a string. A German headline can run longer than the English one, Turkish needs dotted and dotless i, and Arabic runs right to left. Each of these can wreck a layout that was fine in English.
- The hook. A pun or a rhyme in the first second rarely survives. The model has to rewrite the line for the market, not translate it.
- Voice. A new voiceover has a different length. Either the cuts move or the script gets shorter.
- Subtitles and on-screen captions. An ad that plays muted has only its captions to carry the message.
- The call to action and the claims. "Try it free" has a local idiom, and some claims need different wording in some markets.

Translation is one line in that list. The rest is layout, audio and timing.

## The pipeline: five stages, one approval

Simplified, a localization line needs five stages:

1. Source creative. The original, with its editable parts kept separate: the background, the text layers, the voiceover script. If all you have is a flattened PNG, you are already in trouble.
2. Copy adaptation. An LLM rewrites the headline, the caption and the script for the market. Give it the character budget of each text box, the brand's glossary and the tone. "Translate this" gets you a translation. "Rewrite this for a 24-character slot, Brazilian Portuguese, casual" gets you an ad.
3. Image re-render. The adapted text goes back into the layout, and the result is checked for overflow.
4. Voice. New voiceover, retimed cuts, new subtitles.
5. Approval. A person looks at the version and approves it. Nothing ships before that.

The order matters more than the stages. Copy goes first, because every later stage depends on the final text length. Approval goes last; it's the one stage a machine can't do for you.

## Images in minutes: text-in-image without broken layouts

An image localizes in minutes on our line, approval included. The rule I'd give anyone chasing that kind of speed: don't ask an image model to redraw the whole ad just to change the words.

You can get new text into an image two ways.

Re-rendering from a template treats the text as a layer: swap the string, render again, and fonts, spacing and colours stay exactly as the designer left them. Boring, and it should be your default.

Editing the pixels with a model is for text that's part of the artwork, like a hand-lettered title or a sign in a photo. It's slower to check and it fails more creatively.

Whichever you use, check before a human ever sees the result. Measure whether the text box overflows.

Confirm the font has every glyph the language needs (a missing Turkish "ğ" renders as an empty box, and nobody notices until the ad is live). Flip the layout for right-to-left languages.

These checks are cheap code, and every bad version they catch is one less a reviewer has to reject.

## Video in under an hour: dubbing, timing, subtitles

A video takes under an hour, also including approval. So that time isn't pure compute; part of it is a version waiting for a person.

Two kinds of video come in, and they behave very differently.

Template video is the friendly kind. On n8n I built an ad video matrix: product × language × concept × voice, over 54 Creatomate templates, 33 ElevenLabs voices and 11 languages, with Claude adapting the script.

With a template, localization is easy. Text layers re-render cleanly, the new voiceover drops in, and the scene lengths can follow the audio. (The [video pipeline post](/en/research/ai-video-ad-pipeline-storyboard-to-video) covers that matrix in detail.)

A finished video with no source project is the hard case. You have an MP4, a voice, and text burned into the frames. Dubbing tools handle the voice well now.

ElevenLabs' [dubbing docs](https://elevenlabs.io/docs/overview/capabilities/dubbing) describe automatic speaker detection, tone and pace preserved per speaker, and (in their v2.5 model) timing locked to the picture.

The same page also says the dubbed video is a preview, and recommends that for production you replace the audio track on your original video. That part is one FFmpeg command (illustrative file names):

```bash
ffmpeg -i original.mp4 -i dub_pt-BR.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -shortest ad_pt-BR.mp4
```

The video stream is copied untouched, and only the audio changes. What dubbing won't fix is the text in the frames.

If the hook is burned into the first second, you need the source project, an inpainting pass, or a subtitle bar that covers it. Decide which before you promise anyone a dozen languages.

## Where the human sits, and where native checks still matter

In our line, every language version goes past a human before it ships, and both times above include that approval. That sounds slow. It's also why the pipeline can be fast everywhere else.

I'd point a reviewer away from grammar and towards four things: a headline that's correct but flat because the hook died in translation, text that technically fits but crowds the product, a voice whose energy doesn't match the cut, and a claim that reads differently in that market.

A native speaker catches the first and the last far better than anyone else.

If your volume is high, spend native review on the markets with the most budget, and let the automated checks plus one approver handle the long tail.

## Budget the characters before you translate

:::chart{caption="One call to action, characters per language (illustrative)"}
| Language | Characters |
|---|---|
| English: Try it free | 11 |
| Turkish: Ücretsiz dene | 13 |
| French: Essai gratuit | 13 |
| German: Kostenlos testen | 16 |
| Portuguese: Experimente grátis | 18 |
:::

Same button, same meaning, and the longest version is a good deal longer than the English one.

Multiply that by a headline, a caption and a voiceover script, and you see why the character budget goes into the prompt, not into a check afterwards.

The language that needs the most room also changes from phrase to phrase. Above, it was Portuguese. On the next button it's another one, so budget every text on its own.

:::play{kind=fit ask="Widen the button until all five languages fit. How many characters does it need?"}
- EN: Learn more
- TR: Daha fazla bilgi
- DE: Mehr erfahren
- FR: En savoir plus
- PT: Saiba mais
:::

The win I care about isn't the number of versions. It's whether a creative that already works gets a fair chance in a market it wasn't made for.

More languages give a good creative more chances, and we measure how localized versions perform like any other creative.

When you report that kind of result, keep the caveat in the same sentence: a before/after comparison isn't a controlled test, and if the winners are the ones picked for localization, selection alone makes the numbers look better.

How a creative earns the label "super-winner" is its own story, covered in the [creative analytics post](/en/research/creative-analytics-ad-creative-taxonomy).

Cost per version is the next question, and the honest answer depends on the video model, the retries and the records you keep. The [FinOps post](/en/research/finops-generative-ai-phantom-costs) covers how we track that per call.

## Platform tools or your own pipeline

At the time of writing (December 2026), platform tools do part of this for you. In Google Ads, the [Asset Studio help page](https://support.google.com/google-ads/answer/16456563) lists a self-serve tool that adds a voiceover to a video. It doesn't mention dubbing or translation.

ElevenLabs goes further. It launched [Ads Engine](https://elevenlabs.io/blog/introducing-ads-engine-in-elevencreative) in June 2026: it connects to your ad accounts, translates the text, adapts images including text overlays, dubs video and offers an optional approval step.

Its [product page](https://elevenlabs.io/ads-engine) now lists Google, Meta, LinkedIn and TikTok, and says it replaces burned-in captions with translated ones.

If you run a handful of campaigns on one network, start there. Less code to own.

We run our own line, for reasons that are specific to us. Our creatives already come out of our own pipelines, so the editable source exists, and approval sits inside our own launch flow for Meta and TikTok.

If none of that applies to you, the platform tool is probably the better deal.

## What I'd tell anyone starting a localization line

Keep the source editable: layers, scripts, templates. Most localization pain is a flattened file.

Adapt copy against a character budget instead of asking for a translation, and run the cheap checks (overflow, glyphs, text direction, audio length) before any human looks.

Put the human at the end. That's what makes the speed safe.

And report wins with their caveats. "It went up" and "it wasn't a controlled test" belong in the same sentence.

The localization line is one room of a bigger factory; :cmd[open forge] shows the rest, and if you'd rather make one ad than read about thousands, :cmd[forge].
