---
slug: i-hired-an-ai-to-design-my-portfolio
title: "I Hired an AI to Design My Portfolio. Then I Argued With It."
subtitle: "Rebuilding KazeOS v2 with a design agent, a lint rule against slop, and a cat who refuses to be black."
date: 2026-12-15
category: Creative Technology
tags: ["#AI", "#DESIGN", "#BUILD"]
read_time: 7 min
status: DRAFT — Kaze to review
---

My portfolio had been sitting untouched for ten months. Same desktop, same
sprites, same "coming soon" energy. So I did what I do at work every day: I
gave the problem to an agent. Then I spent the evening arguing with it, and
the arguing turned out to be the useful part.

This is the build log.

## The brief: make them laugh, then make them hire

KazeOS was always a joke with a job: a retro desktop OS, a D20 that rolls when
you navigate, and Alba, my cat, wandering around. For v2 I wanted the feeling
you get on Bruno Simon's portfolio, that "wait, I want to play with this"
moment. But lighter. Nobody should need a gaming GPU to read my CV.

Two rules went at the top of the brief, in capital letters:

1. **Zero friction.** Nothing is locked behind a game. Quests, About, CV and
   Contact are always one click away. The play is a bonus layer, never a gate.
2. **No AI slop.** No gradient hero, no glassmorphism card grid, no
   "Hi, I'm X 👋". If it looks like every other AI-generated landing page, it
   failed.

## First argument: "just use three.js"

My first instinct was three.js. Smooth 3D, physics, the Bruno Simon look.
Before committing, I made myself compare it against the alternatives with
real numbers instead of vibes. Gzipped bundle sizes, measured:

:::chart{caption="gzip size in KB, linear scale"}
| Library | gzip | What it's for |
|---|---|---|
| three.js | 181 KB | 3D rendering |
| + react-three-fiber | +56 KB | React bindings |
| Rive runtime | 92 KB | skeletal animation with state machines |
| GSAP core | 27 KB | tweening |
| matter-js | 25 KB | 2D physics |
| Rapier (2D, wasm) | 1,253 KB | physics, but very heavy for a portfolio |
:::

Then I looked at what was actually wrong with v1. The animations felt clunky,
and it wasn't because they were 2D. It was because Alba was a sprite sheet
running at 5 frames per second. Going 3D would have meant modelling and
rigging a cat in Blender to fix a frame-rate problem.

The design agent reached the same conclusion on its own: it built Alba as a
**code-driven skeleton** (springy spine, springy tail, eyes that track your
cursor) and wrote "three.js isn't needed" in its plan. Same cat, same pixel
look, animated at your screen's refresh rate.

Lesson I wrote down: a library someone mentions is a *candidate*, not a
decision.

## Second argument: the agent caught me making things up

I wrote in the brief that Alba is :alba["a black cat."]{coat=black} The agent looked at the
reference sprites I'd uploaded and pushed back politely: the images show a
**:alba[brown tabby with a white chest and a turquoise collar]{coat=tabby}**. Which is correct.
That's my cat. I had typed a detail from nowhere.

It's a small thing, and it's exactly the kind of thing that ends up in
production. Now every personal detail on this site has to come from a source:
a file, a photo, or me saying it out loud.

## Third argument: I was wrong about mobile

After round one I reported mobile bugs: text overflowing, the Contact button
missing. The agent said it couldn't reproduce them at 390px. I was sure.

I wasn't right. I'd been taking "mobile" screenshots with headless Chrome and
`--window-size=390,844`. Desktop Chrome won't shrink a window below roughly
500px, so the page was rendering at 500px and my screenshot was cropping it.
Fake overflow, fake missing button.

Real mobile emulation goes through the DevTools protocol
(`Emulation.setDeviceMetricsOverride` with `mobile: true`). Then check two
numbers: `innerWidth` and `document.documentElement.scrollWidth`. If they're
equal, nothing overflows. Both were 390. The agent was right, and my test
setup was the bug.

## Measuring "not slop"

"Make it not look AI-generated" is a taste call, and taste calls are hard to
hand to a machine. Open Design ships an anti-slop linter that turns part of
that taste into rules. It flags things like raw colors living outside your
design tokens, or sections nobody can reference. Every prototype went through
it:

- Round 1: two of three directions came back **clean**; the third had 23 hex
  colors outside `:root`.
- Final: one version **clean**, the other with a single minor note.

It doesn't replace taste. It does catch the moment a design starts drifting
into "default".

## How it went: three directions, two variations, one wild

- **Round 1** (about 14 minutes of agent time): three directions.
  *Play with Alba* (your cursor is her toy), *Explore & loot* (a dungeon map
  where metrics drop as loot), and *Wake the world* (it starts quiet and
  wakes up as you interact).
- **Round 2**: I kept what I loved from each. Feeding Alba came back. The D20
  got critical rolls: a natural 20 turns the moon into an eclipse; a natural
  1 throws a fake kernel panic. Quest windows got longer and more interactive.
  I asked for two variations: one calm and combined, one where the agent
  could **go wild**.
- **Round 3**: the terminal got its own show.

I picked **wild**. The moon is a giant D20. The letters of my motto fall over
when you click them. There's a roof and a basement.

## The terminal is where I had the most fun

Type :cmd[/] and a command palette opens, the way it does in Claude Code. Some
commands from the classic terminal toy box are in there:

- :cmd[neofetch], with an ASCII logo of Alba made from her own pixels.
  `Kernel: cat`. `CPU: Product Brain`. `GPU: Developer Hands`.
- :cmd[sl], the train you get when you mistype :cmd[ls]. On this site it drives
  across the desktop and knocks letters off the headline.
- :cmd[donut], :cmd[matrix], :cmd[fire], :cmd[pipes], :cmd[aquarium] (the fish avoid Alba),
  :cmd[figlet hi | lolcat].
- :cmd[hackkaze], a movie-style "hack" with hex dumps that say `purr.exe` and a
  progress bar for "bypassing the purr-wall". It opens with
  `SIMULATION. Every host, port and password below is made up.` because
  it is.

And one command that isn't in the palette. You have to find it. It's for my
wife, and it's drawn the way she'd draw it: she's an architect.

## What I'd tell anyone doing this

- **Give the agent real content.** My CV and LinkedIn went in on day one.
  Lorem ipsum gets you lorem-ipsum design.
- **Upload references.** The agent can't respect what it can't see. Alba's
  sprites fixed my own mistake.
- **Verify like it's someone else's PR.** Lint it, open it, measure it, then
  check your measuring tool.
- **Keep the arguments.** Most of the good decisions on this site came from
  a disagreement: three.js versus a 5fps sprite, a black cat versus a tabby,
  "it overflows" versus "check your viewport."

The site you're on is the result. Try :cmd[/] in the terminal, and if you find the
hidden command, say hi to the architect.
