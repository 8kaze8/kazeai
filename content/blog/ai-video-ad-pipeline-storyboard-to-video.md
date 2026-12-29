---
key: ai-video-ad-pipeline-storyboard-to-video
slug: ai-video-ad-pipeline-storyboard-to-video
title: "Storyboard to video: how I build AI video ad pipelines"
subtitle: "Templates or generative video, frames before clips, and the polling loop nobody puts in the demo. What production taught me."
date: 2026-12-16
category: Creative Technology
tags: ["#VIDEO", "#N8N", "#ADS", "#CREATIVE"]
read_time: 7 min
seo_title: "AI Video Ads Pipeline: Storyboard to Video (fal.ai)"
seo_description: "An AI video ad generator workflow that holds up in production: LLM storyboard, first/last frames, Kling and Seedance on fal.ai, polling, FFmpeg."
---

- Approve cheap stills first; generate the expensive video after.
- Treat every generation as an async job with saved state.
- Keep templates for proven formats, generative video for new ideas.

An AI video ad generator workflow has four stages: an LLM plans the scenes, an image model makes the key frames, an image-to-video model animates each scene into a clip, and FFmpeg merges and finishes the result.

Most of the engineering is in the waiting. Generation jobs are asynchronous, so the real work is polling, state and retries.

At NativeMinds, a storyboarded video goes from brief to finished ad in under an hour, and a static ad in minutes.

Images are still most of what we make; video is the smaller, slower, more expensive share, and the share where the engineering choices show most.

Here is how the video side is built, and the parts I'd build differently if I started again.

## Two ways to make video ads at scale: templates or generative

There are two kinds of video pipeline, and I'd want both.

A template pipeline fills a pre-designed video with new text, footage and voice. The output is on-brand and each extra version is cheap. It also looks like a template.

A generative pipeline makes new footage from a prompt or a frame. Each output is different. That's what you want when testing new concepts, and what you get anyway when you didn't want it.

Every generation is a small :cmd[roll d20]. Sometimes it's a natural 20. Sometimes the cat in your ad has five legs.

I've built both. The template one came first, on n8n.

## The template matrix: 54 templates, 33 voices, 11 languages

The n8n ad video matrix crossed product × language × concept × voice over 54 Creatomate templates, 33 ElevenLabs voices and 11 languages. Claude adapted the script for each language.

[Creatomate's API](https://creatomate.com/docs/fundamentals/getting-started/api-automation) turns a template plus a set of changes into a rendered video in one request, which makes it a good fit for a matrix: the workflow builds the combinations, sends a render request per cell, and collects the files.

We measured which templates won, and the best one clearly beat the rest.

That is the reason to keep a template line even after you have generative video: once you know a format works, you want a hundred cheap, predictable versions of it, not a hundred surprises.

In that matrix, language was just one more axis. The [ad localization post](/en/research/ai-ad-localization-pipeline) covers what changes when the source is a finished MP4 instead.

The matrix also had a prompt-to-video branch: Claude planned the scenes, Kling animated them from a first and a last frame, and FFmpeg merged the clips.

That branch is the generative pipeline in small, and the rest of this post follows its shape.

## Storyboarding with an LLM

The storyboard is the contract for everything after it. Ask the model for structured output, one object per scene, with everything later stages need. An illustrative scene (not from a real brief):

```json
{
  "scene": 2,
  "duration_s": 5,
  "first_frame": "close-up, phone on a bed, book summary on screen",
  "last_frame": "same phone, hand picks it up, morning light",
  "motion": "slow push-in, hand enters from the right",
  "voiceover": "Fifteen minutes. One book."
}
```

Rules that save money later:

- The model writes the first and last frame of each scene as separate prompts. This makes it think about the motion between them, not only the look.
- Check that the durations add up to the target length before anything is generated, and reject the plan if they don't.
- The voiceover line lives with its scene, so its length can be checked against the scene's duration.

## Frames first: first/last-frame control with Kling and Seedance

Generate the stills before any video. A still is cheap and quick to look at, and a person can approve frames in seconds.

Video is the expensive part, so it should only start from frames someone has already said yes to.

I've used both in production, and both can do it. fal's own [Seedance 2.0 vs Kling 3.0 comparison](https://fal.ai/learn/tools/seedance-2-0-vs-kling-3-0) lists start and end image support and 1080p output for Kling 3.0 Pro.

Seedance 2.0's [image-to-video page](https://fal.ai/models/bytedance/seedance-2.0/image-to-video) takes a start frame (`image_url`) and an optional end frame (`end_image_url`).

That page now offers 1080p too; the comparison, from April 2026, still says 720p. Per second, [Kling 3.0 Pro](https://fal.ai/models/fal-ai/kling-video/v3/pro/image-to-video) is the cheaper of the two on fal at the time of writing (December 2026). Prices move; check them before you budget.

In the İzmir workshop, the chain was GPT Image for the frames, then Seedance for the video. The first-and-last-frame trick matters more than the model choice.

With only a first frame, the model decides where the scene ends. With both, you decide, and consecutive scenes can share a frame, so the cuts line up.

:::play{kind=order ask="Tap the steps in order, so no video is generated before a person has approved its frames."}
1. Write the storyboard, scene by scene

   Every later step reads from it: frames, motion, voiceover, durations.
2. Check that the durations add up

   A wrong plan costs nothing to reject while nothing has been generated.
3. Generate the first and last frames

   Stills are cheap, so mistakes should show up here.
4. A person approves the frames

   This is the last cheap place to say no.
5. Animate the frames into clips

   The expensive step starts only from frames someone said yes to.
6. Merge the clips with FFmpeg

   Merging needs every clip, so it waits for all the scenes.
:::

## Async generation done right: polling loops and state machines

This is the part most tutorials skip. A video request doesn't return a video. On fal, you submit to a queue and get a request id back.

The [queue docs](https://fal.ai/docs/documentation/model-apis/inference/queue) describe three statuses (`IN_QUEUE`, `IN_PROGRESS`, `COMPLETED`), a status endpoint to poll, and a result endpoint to call once the job is done. `COMPLETED` also covers failed jobs, which carry an `error` field.

A minimal polling loop, illustrative and not our production code:

```ts
async function waitFor(app: string, id: string): Promise<unknown> {
  const base = `https://queue.fal.run/${app}/requests/${id}`;
  const headers = { Authorization: `Key ${process.env.FAL_KEY}` };
  for (let i = 0; i < 120; i++) {
    const res = await fetch(`${base}/status`, { headers });
    const { status, error } = await res.json();
    if (status === "COMPLETED") {
      if (error) throw new Error(error);
      return (await fetch(base, { headers })).json();
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error(`timed out waiting for ${id}`);
}
```

That loop is fine for a workshop. In production it isn't enough, because a video has many scenes and each scene goes through several jobs. So each scene gets a small state machine:

`planned → frames_ready → frames_approved → clip_submitted → clip_ready → merged`

with `failed` reachable from every step. Store the state and the request id after every transition.

When something breaks halfway (and with six scenes and two models, something will), you resume from the last good state instead of paying for scene one again.

Two more details from fal's docs deserve code. Webhooks can replace polling, but the [webhook docs](https://fal.ai/docs/documentation/model-apis/inference/webhooks) tell you to expect repeat deliveries, so deduplicate on the request id.

And, per the queue docs, cancelling an in-progress request only sends a signal: the job may still complete. Your cost records should expect jobs you thought were dead.

The [FinOps post](/en/research/finops-generative-ai-phantom-costs) is about what happens when cost records and reality drift apart.

Once the polling loops multiply, I'd hand them to a durable workflow engine rather than grow my own retry code. That move is the subject of the [durable workflows post](/en/research/durable-workflows-ai-pipelines).

## Merging and finishing with FFmpeg

If every clip has the same codec, resolution and frame rate, the [concat demuxer](https://ffmpeg.org/ffmpeg-formats.html#concat-1) joins them without re-encoding:

```bash
printf "file '%s'\n" scene_*.mp4 > list.txt
ffmpeg -f concat -safe 0 -i list.txt -c copy merged.mp4
```

The [FFmpeg docs](https://ffmpeg.org/ffmpeg.html) describe `-c copy` as stream copy with no decoding or encoding, which is why it's fast and lossless.

If the clips come from different models, they often won't match, and you need one re-encode pass with a fixed size and frame rate. After the merge come the voiceover, the music, the captions and the end card.

Those are the same for every scene count, so they belong in a finishing step of their own.

## Under an hour: where the time goes

I don't have a per-step breakdown to show you.

What I can say is that a video run has many more steps than a static one, and a lot of them are waits: the generation queue, a retry after a bad clip, a person looking at frames.

A faster model shortens one wait. Resuming from state and never re-generating a scene that already passed shortens the rest.

The template side scales differently. Its size is the product of its axes, so each new axis multiplies the work the workflow can produce without adding a single new render setup:

:::chart{caption="The n8n ad video matrix, building blocks per axis (count)"}
| Axis | Count |
|---|---|
| Creatomate templates | 54 |
| ElevenLabs voices | 33 |
| Languages | 11 |
:::

That's also why the matrix needs a ceiling. Nobody wants every cell rendered; the workflow should render the combinations someone asked to test.

## The workshop kit, and where to slow down

In May 2026 I ran the first official n8n community workshop in İzmir, "Storyboard to Video": GPT Image frames into Seedance video, with polling loops and state machines in n8n.

I published the workshop kit afterwards. In October I spoke about AI social media content production at the n8n × fal meetup in İzmir, with a live demo; 134 people registered.

If you build from the kit, be careful in two places. The first is the polling loop: give it a ceiling and a timeout, or one stuck job holds the whole workflow open.

The second is state. Write it down after every step, even in n8n, even for a demo. If you're still choosing where to build this, the [n8n vs Zapier vs Make post](/en/research/n8n-vs-zapier-vs-make-ai-workflows) covers that call.

## If I were starting a video ad pipeline today

- Keep a template line for formats that already win, and a generative line for new concepts.
- Make the storyboard structured and validate it, scene by scene.
- Approve stills before spending anything on video.
- Treat every generation as an async job with a state, a timeout and a ceiling on retries.
- Merge with stream copy when the clips match, and re-encode once when they don't.

The production version lives in [The Creative Factory](/en/quests/creative-factory); :cmd[open forge] walks through it stage by stage. A Telegram-run content system with the same plan-then-generate shape is :cmd[open social].
