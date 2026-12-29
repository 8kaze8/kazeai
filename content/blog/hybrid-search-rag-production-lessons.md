---
key: hybrid-search-rag-production-lessons
slug: hybrid-search-rag-production-lessons
title: "Hybrid search RAG: what a support bot and a building-code assistant taught me"
subtitle: "Keyword search plus pgvector, fused with reciprocal rank fusion, reranked, then graded by an LLM judge. How I built it, and where each step falls short."
date: 2026-12-16
category: AI Agents
tags: ["#RAG", "#AI", "#AGENTS"]
read_time: 6 min
seo_title: "Hybrid search RAG: lessons from a support agent"
seo_description: "Hybrid search RAG in Postgres: pgvector plus full-text search, reciprocal rank fusion, reranking and LLM-as-a-judge evals from a production support bot."
---

- Keyword search finds codes. Vector search finds meaning.
- Merge the two lists with RRF, then rerank the top 20.
- If nothing scores well, say "I don't know".

Hybrid search RAG means running two searches over the same documents, a keyword (full-text) search and a vector search, then merging the two ranked lists before the model sees anything.

The usual merge is reciprocal rank fusion. A reranker then reorders the top results. You need it when your questions contain exact strings that embeddings blur: product codes, order numbers, clause numbers.

I've built it twice. LeanBot, a multi-agent e-commerce support system, took response time from 12 hours to under 3 seconds and scored 4.3/5 accuracy with an LLM-as-a-judge QA.

Mimario does RAG over building regulations. Both use Supabase pgvector with hybrid search. This is how the pieces fit, with the caveats I'd want someone to tell me.

## RAG in one minute

A language model only knows what it was trained on and what you put in the prompt.

Retrieval-augmented generation is the second option done systematically: split your documents into chunks, store them so you can search them, and at question time fetch the most relevant chunks and hand them to the model with the question.

The model answers from your text, and you can show the user where the answer came from.

Everything interesting in RAG happens in the "fetch the most relevant chunks" step. If retrieval brings back the wrong passage, the best model in the world will write a fluent answer about the wrong thing.

## Why vector search alone isn't enough

Vector search compares meaning. "How do I send this back?" lands close to a chunk about returns even though the words don't match. That's why people use embeddings, and for paraphrased questions it works well.

It's weaker on strings that carry no meaning of their own, where embeddings [can miss exact matches](https://www.anthropic.com/research/contextual-retrieval).

A product code, an order number, "Article 14, paragraph 3": to an embedding model these are mostly noise, and two codes that differ by one digit can end up nearly identical in vector space.

A keyword index treats them as exact tokens, which is what you want.

Support questions mix both kinds, as in "where's order 4417, it was the blue one", and building regulations are full of clause references. LeanBot and Mimario both run hybrid search.

The [pgvector README](https://github.com/pgvector/pgvector) recommends the same thing: use it together with Postgres full-text search, then combine the results with reciprocal rank fusion or a cross-encoder.

:::play{kind=sort ask="Which search is the safer bet for this question?"}
- Keyword search
  - Where is the manual for part KX2041?

    The code has no meaning to compare. It must match exactly.
  - What does Article 14, paragraph 3 say?

    Article 15 looks almost the same to an embedding. The number decides.
  - What does error E17 mean?

    E17 and E71 are different faults. Only an exact match separates them.
- Vector search
  - The lamp arrived in pieces, what now?

    The help page says "damaged items". Different words, same meaning.
  - Can I change my mind after buying?

    The policy says "returns". The question never does.
:::

## Hybrid search in Postgres: pgvector, full-text and RRF

Postgres can do both searches in one query. Each chunk row gets an embedding column (pgvector) and a `tsvector` column (full-text).

Supabase's [hybrid search guide](https://supabase.com/docs/guides/ai/hybrid-search) has a complete function. Here is the core of the idea in plain SQL, illustrative rather than lifted from either project:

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

`$1` is the query embedding and `$2` is the raw question. `<=>` is pgvector's cosine distance. The `'simple'` text search configuration [only lower-cases words](https://www.postgresql.org/docs/current/textsearch-dictionaries.html) and skips stemming, so a code isn't cut down to a stem; for prose in a specific language you may want that language's configuration instead, or two `tsvector` columns.

The fusion is the last `select`. Reciprocal rank fusion comes from a short [SIGIR 2009 paper by Cormack, Clarke and Büttcher](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf): each document scores 1 / (k + rank) in every list it appears in, summed.

The paper fixed k = 60 in a pilot and found the choice "was not critical". Supabase's function [defaults to 50](https://supabase.com/docs/guides/ai/hybrid-search).

Work the numbers and the curve is flatter than you'd guess:

:::chart{caption="RRF score contribution by rank, k = 60, × 1000"}
| Rank in one list | Score |
|---|---|
| 1 | 16.4 |
| 2 | 16.1 |
| 5 | 15.4 |
| 10 | 14.3 |
| 20 | 12.5 |
| 50 | 9.1 |
:::

A chunk ranked first by only one search scores 16.4. A chunk ranked tenth by both scores 28.6 and wins. RRF rewards agreement between the two searches far more than a single strong placement.

For support questions that's usually right, and it's also why a reranker comes next.

## Reranking the shortlist

Fusion gives you a decent top 20. A reranker reads the question and each candidate together and sorts them by relevance. That catches the chunk both searches liked for the wrong reason.

LeanBot used [Cohere Rerank](https://docs.cohere.com/docs/rerank) for this.

Cohere describes its rerank models as sorting "text inputs by semantic relevance to a specified query"; the current Rerank 5 models return each document with a calibrated score between 0 and 1.

Rerank the fused shortlist, not the whole table: one Rerank 5 request [takes up to 10,000 documents](https://docs.cohere.com/docs/reranking-best-practices).

And pass structured data such as product records [as YAML strings](https://docs.cohere.com/docs/rerank-overview).

A calibrated score also gives you a threshold. Cohere suggests [finding yours with 30–50 representative queries](https://docs.cohere.com/docs/reranking-best-practices) from your own domain.

If nothing in the shortlist scores well, the honest answer is "I don't know, here's a human", not a confident paragraph built on the least-bad chunk.

## Multi-agent support: 12 hours to under 3 seconds

[LeanBot](/en/quests/leanbot) was one of 11 AI automation projects I shipped as AI Product Manager at OBK Automation.

The stack: a Next.js front end with generative UI, n8n orchestrating agents on Gemini 2.5 Flash, Supabase pgvector for retrieval, hybrid search with Cohere reranking.

Response time went from 12 hours to under 3 seconds. The quest page has a demo where you can race the two timers: :cmd[open leanbot]. Bring a book for the left one.

That number measures how fast a customer gets an answer. Whether the answer was right is a separate question, and the next section's.

A design point I'd make about the multi-agent side: not every question is a retrieval question. "What's your return policy?" lives in documents.

"Where is my order?" lives in a live system and needs a tool call, not a search. If you find yourself embedding order statuses, stop and give the agent a tool instead.

That's the line between RAG and tools, and protocols like MCP are the tool side; I explain them in [what is MCP](/en/research/what-is-mcp-model-context-protocol). For what makes something an agent in the first place, see [AI agents for marketing](/en/research/ai-agents-for-marketing).

## LLM-as-a-judge: what 4.3/5 does and doesn't mean

LeanBot's answers were graded by an LLM-as-a-judge QA and scored 4.3/5 on accuracy. A judge model is the practical way to grade hundreds of answers. It's also a model, with a model's habits.

The reference paper here is [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) (Zheng et al.).

It found that strong judges such as GPT-4 agree with human preferences over 80% of the time, about the level humans agree with each other.

It also documents position bias, verbosity bias and self-enhancement bias, plus limited reasoning ability.

What I'd do with that list:

- Give the judge a reference answer or the retrieved passage, so it grades against something instead of against its own taste.
- Use a different model as the judge than the one answering, because of self-enhancement bias.
- If you compare two answers, run the comparison twice with the order swapped.
- Read a sample yourself. A 4.3 average can hide a cluster of confident wrong answers on one topic.

So 4.3/5 is a useful signal. I'd report it next to how the judge was set up, every time.

## Same pattern, different domain: Mimario

[Mimario](/en/quests/mimario) is a RAG assistant for building regulations: ask in plain language and get the part of the code that applies. Same base (pgvector, hybrid search), with LangChain on top.

Regulations push hybrid search harder than support does. Questions are fuzzy ("how wide can this corridor be?") and answers are anchored to exact clauses.

For a domain like this I'd always return the source page with the answer, so the reader can check it. :cmd[open mimario] shows the idea on a shelf of 40 drawn pages.

[Medi AI](/en/quests/medi-ai), a 48-hour Google ideathon project, ran on the same pair: Gemini for the model, LangChain around it. Forty-eight hours is a good test of whether you can wire those pieces without thinking about it.

## What I'd copy into the next RAG project

- Start hybrid. Keyword plus vector costs one extra column and one CTE.
- Use RRF to fuse; don't spend a week tuning k.
- Rerank only the shortlist, and use the reranker's score to decide when to say "I don't know".
- Route live data (orders, accounts) to tools, not to the vector index.
- Grade with an LLM judge, publish how the judge was set up, and still read a sample by hand.
- Return the source with every answer.

If you're building the orchestration in n8n, as LeanBot did, the tool choice is covered in [n8n vs Zapier vs Make](/en/research/n8n-vs-zapier-vs-make-ai-workflows).
