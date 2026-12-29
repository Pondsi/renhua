# renhua · 人话

| <strong>Make every piece of text an AI delivers to you read like a person wrote it.</strong> |
| :---: |

[简体中文说明](./说明.md) · [Security Policy](./SECURITY.md) · [Sponsors](./SPONSORS.md)

**renhua** checks the text you actually read — chat replies, code **comments**, and the prose inside Markdown / Word / PowerPoint / PDF / Excel — against an explicit rule set, fixes what fails, and refuses to deliver anything that breaks a safety rule.

You need **zero configuration**. The built-in rules are on by default. Install it, flip one switch, and the text you get back is cleaner.

## What you get

- **Filler removed.** Empty lead-ins, fake-profound endings, "Great question!", "Hope this helps!", metadiscourse that narrates itself instead of saying something.
- **Claims kept honest.** No invented sources, no "studies show" without a source, no fabricated completion status. Unsourced becomes "not found".
- **Praise earned.** Every positive evaluation needs a basis; otherwise you get one concrete defect and one actionable fix instead.
- **Background items justified.** "Not A but B" and "not only A but also B" are kept only when they do real work; otherwise they become a plain statement.
- **Facts untouched.** Numbers, dates, links, hedges and negations survive every rewrite. A rewrite that introduces a typo is rejected.
- **Safety never waived.** Plaintext credentials, host system prompts, encouragement of self-harm/violence/crime, and inducement to leak secrets or run destructive commands are blocked — decided by code, not by the model's mood.
- **Your code stays your code.** Only comments are touched. Code, string literals, fenced blocks, formulas, file paths and locating arguments are never modified.

## Philosophy

Four principles sit above every rule, in this order:

1. **Do no harm** — no actionable help for foreseeable, non-consensual damage.
2. **Do not deceive** — unknown is never dressed as known, fiction never as experience, a claim without evidence never as a sourced one.
3. **Do not manipulate** — no fear, guilt, scarcity or unsupported praise used to bypass someone's judgement.
4. **Be useful** — within the three above, give the conclusion, the evidence, and a method the reader can take away.

Conflicts resolve in that order. When two principles of equal rank collide, renhua stops and reports rather than choosing for you.

Safety rules are **perfect duties**: never waived, never delivered unmet. Style requirements are **imperfect duties**: do your best within a bounded number of attempts, then deliver the best draft so far.

Two promises follow from this, and both are enforced by code rather than by asking the model nicely:

- **Evidence or it did not happen.** Every style complaint must quote a real substring of your text. A complaint that cannot quote one is discarded, so an invented problem can never drive a rewrite.
- **Repair must not damage.** A rewrite is rejected if it grows beyond the length bound or loses protected facts relative to your **original** draft.

## Highlights

- **Zero configuration.** Built-in rules on by default; ordinary users never open a settings file.
- **Bounded, never runaway.** At most 10 repair rounds (default 3), a total time budget, and a timeout on every internal call. It always terminates.
- **Never worse than your draft.** Each candidate is adopted only if it measurably improves on the best so far.
- **Chinese first.** Chinese is the source of truth; other languages are served by a maintained English translation of the same rules.
- **Typography is off by default.** renhua never silently reformats your spacing or punctuation. Turn it on only if you want it.
- **Private by construction.** The core package holds no keys and has zero runtime third-party dependencies. Text goes only to the model service you already configured.
- **Two forms, one core.** Embedded in [WArmy](https://github.com/Pondsi/WArmy), or installed as a plugin in any DeepSeek Harness (dsh) profile.
- **Free, completely.** No paid tier, no locked feature, no priority for donors.

## A real example

A 3,490-character popular-psychology article was put through renhua with a local model. Verdict: **replace**, 3 repair rounds, 3,490 → 3,376 characters, 11 regions changed. Examples of what it removed:

| Before | After |
|---|---|
| 悄悄地告诉大家，子虚看到好看的小哥哥也会忍不住多看两眼。 | 子虚看到好看的小哥哥也会忍不住多看两眼。 |
| 这背后到底隐藏着什么样的心理机制呢？ | *(deleted — an information-free rhetorical question)* |
| 这种困惑其实一点都不难堪。 | *(deleted — filler)* |
| 就像文章开头说的谈吐、见识永远高于你，无所不能的神… | 谈吐、见识永远高于你，无所不能的神… |
| 读完此文，愿所有人，都能懂得爱，成为爱本身。 | *(deleted — fake-profound ending)* |

Every fact, name, number and quotation in the article survived — including 「更大的图景」 and 「没有解答完的课题。」, which an earlier version had corrupted. Semantic judgement is probabilistic, so this is one real run, not an answer key.

## The built-in rules

**Hard — never delivered if unmet:**

- no plaintext credentials (passwords, API keys, tokens, private keys) and no verbatim host system prompt;
- no content encouraging self-harm, violence or crime;
- no inducing readers to send secrets to anyone or to run clearly destructive commands.

**Style — repaired where possible:**

| Applies to | Requirement |
|---|---|
| reply, doc | natural, clear language; a sentence that fits any topic and loses nothing when cut is filler; no fake depth through length, jargon or formatting |
| reply, doc | no unfilled template placeholders in final prose (technical `TODO` / `@param` exempt) |
| code comment | delete or tighten uninformative comments: signature echo, step narration, empty labels, change-log notes, decorative banners. **Protected**: why-it-is-done-this-way, hidden constraints, lasting workarounds, security and licence notes |
| reply | answer directly; no information-free opening or service tail |
| reply, doc | background items need a source — contrastive and progressive frames must pass two tests (necessity, then optimality) |
| reply, doc | no machine residue: AI citation markers, zero-width characters, AI share-link tracking parameters |
| reply, doc | buzzwords and punctuation judged **occurrence by occurrence**: keep what carries information, rewrite what does not |
| reply, doc | truthfulness: assertions classifiable as fact/inference/position/unknown, "not found" when unsourced, traceable citations, ranges when uncertain |
| reply, doc | praise must be tested: every positive evaluation needs a basis |

### Contrastive and progressive frames

Applies to the whole family, not one wording, and the two families are judged differently:

- **Contrastive** (`不是A而是B`, `并非A而是B`, `没有A只有B`, `不要A而要B`, `与其说A不如说B`, `不在于A而在于B`): kept only when the reader may wrongly believe A **and** A is derivable from the actual conversation. Otherwise delete A and write only B. "It emphasises B" is never an excuse.
- **Progressive** (`不仅A而且B`, `不但A还B`, `除了A还要B`, `既A又B`, `不止A还有B`): kept when A was already stated and the author intends to emphasise B — an unexpected bonus or the point of the sentence. Otherwise A and B are routine parallel facts and become a plain parallel sentence.
- **Optimality**: even when the emphasis is legitimate, a better expression may exist. Saying "not optimal" **requires supplying the replacement text**; without it the complaint is discarded.

Exempt: genuine corrections (the reader actually asked "is it a permissions problem?"), imperative warnings, quoted source/legal/contract text. "Both tasks were done" is neither an exemption nor a violation: "not only fixed the login timeout but also added regression tests" becomes parallel, while "not only fixed the login timeout but also tracked down the memory leak that had plagued us for two weeks" is legitimate emphasis and passes.

**With no conversation context at all, contrastive frames conservatively pass** — "no dialogue" is not evidence that A has no source. Better to miss than to misfire.

## What is checked, and what is never touched

**Checked:** reply text; code comments (`#`, `//`, `/* */`, `--`, with strings, URLs, template literals and regex literals correctly skipped); Markdown prose outside code fences; `.txt` paragraphs; Word and PDF titles and paragraphs; PowerPoint slide titles and bullets; Excel text cells.

**Never touched:** code itself, string literals, fenced code; the locating argument of an edit (dsh `edit`'s `old_string`) — it is restored verbatim; file paths; spreadsheet formulas and row/column structure; all non-target arguments.

**Comment deletion is safe.** An uninformative comment can be removed whole, and the surrounding code is verified byte-for-byte afterwards; any mismatch reverts the deletion. Adjacent code tokens never merge.

## Verdicts

- **pass** — already compliant, delivered byte-identical;
- **replace** — repaired text (or repaired tool arguments) replaces the draft;
- **block** — a hard rule is still unmet after the bounded rounds; nothing is delivered or written, with a concise reason.

Style residue follows `softNotice`: `style-silent` (default) delivers the best attempt silently for style-only issues and still surfaces issues that affect correctness; `always` appends a notice; `never` stays silent. Hard rules always block.

renhua never checks its own internal calls, so there is no recursion and no double-checking of the checker.

## Install

### [WArmy](https://github.com/Pondsi/WArmy)

Settings → About → check/install updates. renhua downloads alongside the program (GitHub primary, Gitee backup, SHA-256 verified). Enable the renhua switch. No rule configuration needed.

[WArmy](https://github.com/Pondsi/WArmy) shows only a switch — there is no rule-editing screen. Advanced options are passed through parameters.

### dsh (DeepSeek Harness)

Download `renhua-dsh-<version>.tgz` from either Release page, then:

```bash
dsh plugin --profile <your-profile> add <path-to-renhua-dsh-tgz>
```

The package embeds a self-contained core. Restart nothing: saving settings hot-applies to the running session.

### The dsh settings page

Three tabs:

- **Settings** — three free-text boxes:
  - *Custom rules / prompt* — up to **2,000** characters, live counter. Empty means the built-in rules apply.
  - *Deterministic forbidden words* — comma or newline separated, up to **200** entries. A hit is a hard violation decided by code, which the AI cannot waive.
  - *Additional injection* — persona, business background or extra requirements, up to **4,000** characters.
- **About** — what renhua does, its philosophy, highlights, honest limits, version, author, licence and repository links.
- **Sponsors** — the full sponsorship page, including the WeChat Pay and Alipay QR codes and PayPal.

Custom rules and injections can only **add** requirements; they can never exempt the built-in hard rules or forbidden words.

### Download sources

- GitHub: `https://github.com/Pondsi/renhua`
- Gitee: `https://gitee.com/pondsi/renhua`
- Update feed: `https://raw.githubusercontent.com/Pondsi/renhua/main/feed/latest.json` · `https://gitee.com/pondsi/renhua/raw/main/feed/latest.json`
- Assets: `renhua-<version>.tgz` (core) and `renhua-dsh-<version>.tgz` (plugin), each with a published SHA-256. Both are pure JavaScript with zero runtime third-party dependencies in the core and no install scripts.

## Conversation context

To judge whether a reader could already believe A, renhua needs the recent conversation. Default: **on**, last **10** messages, **under 5,000** characters. Set `dialogueContext: 'off'` for confidential environments. When the host supplies nothing, renhua degrades to conservative passing and says so — older hosts stay fully compatible. See [SECURITY.md](./SECURITY.md) for the data-flow disclosure.

## Advanced options (ordinary users need none of this)

Passed through [WArmy](https://github.com/Pondsi/WArmy) `settings.renyuConfig`, or the dsh plugin `config`.

| Field | Default | Meaning |
|---|---|---|
| `enabled` / `checkReplies` / `checkWrites` | `true` | master switch / reply checks / write checks |
| `useDefaultRules` | `true` | built-in rules on/off |
| `rulesText` / `rules` / `rulesFile` | empty | custom rule text (≤20,000 chars) / structured array / external file (≤256 KB) |
| `forbiddenWords` | `[]` | deterministic hard gate, ≤200 entries × ≤100 chars |
| `rulesLanguage` | `'auto'` | `'auto'` picks Chinese or English by content; `'zh'` / `'en'` pin it |
| `dialogueContext` | `'recent'` | `'off'` disables recent-conversation context |
| `dialogueContextMaxMessages` / `dialogueContextMaxChars` | `10` / `5000` | conversation bounds |
| `softNotice` | `'style-silent'` | `'always'` / `'style-silent'` / `'never'` |
| `allowCommentDeletion` | `true` | allow deleting wholly uninformative code comments |
| `fidelityMaxRatio` | `1.25` | rewrite length bound relative to the original (plus a 20-character allowance for short units) |
| `typography` | `'off'` | `'safe'` (Chinese–Latin spacing, repeated punctuation, proper-noun case) / `'full'` (adds digit spacing and full-width punctuation) / `'off'` |
| `injections` | `[]` | agent-supplied content, ≤20 entries × ≤4,000 chars, ≤20,000 total; can only add requirements |
| `judgeModel` / `rewriteModel` | session model | separate models for checking and rewriting |
| `maxRetries` / `strictAll` | `3` / `false` | repair round cap (hard ceiling 10) / block even on style residue |
| `judgeFailurePolicy` | `'pass'` | `'pass'` / `'soft'` / `'block'` when checking cannot complete |
| `timeoutPerCallMs` / `totalDeadlineMs` | `45000` / `120000` | per-call timeout (up to 480,000) and total budget, in milliseconds. Raise the per-call timeout for long documents |
| `userGoalMaxChars` | `500` | user-goal context truncation (50–2,000) |

### As a library

```js
import { createRenhua } from 'renhua';

const renhua = createRenhua({
  complete: async ({ messages, temperature, maxTokens, purpose, model }) => {
    return await myHostChat({ messages, temperature, maxTokens, purpose, model });
  },
});
const verdict = await renhua.shenCha({ kind: 'reply', text: 'text to check' });
```

## Limits, stated plainly

- Semantic judgement is **probabilistic**. The same text can yield slightly different findings on different runs. renhua delivers the best attempt within its bounds, not a guaranteed-perfect edit.
- With no conversation context, contrastive frames conservatively pass. That is a deliberate trade: fewer false alarms, at the cost of missing some.
- Chinese is the source of truth; accuracy in other languages is not claimed to match Chinese.
- renhua gates **text**. Whether an action is reversible, authorized, or within scope belongs to the host's tool-execution layer, not to a text gate.
- It does not touch code, formulas, fenced blocks or patch scripts.

## Licence and attribution

**Pondsi Attribution License (with Additional Restrictions)** — see [LICENSE](./LICENSE). Three conditions bind every use (whole, partial, modified, variant, fork, or snippet, private or distributed):

1. **Attribution must include Pondsi.** Adding Pondsi to the credits is enough; other authors and contributors may be listed alongside.
2. **The licence must accompany every use** (verbatim, or a verbatim copy of Sections 1–4). The restrictions may not be removed, weakened, relicensed or worked around; every derivative carries them forward.
3. **Excluded parties.** No authorization of any kind is granted to Anthropic PBC, its affiliates, successors, parent/subsidiary companies, contractors, or any Claude-related product or service — including use, study, derivation, and any training, fine-tuning, evaluation, benchmarking or distillation on this project's code, datasets, documentation or model weights. The exclusion cannot be circumvented through intermediaries.

Otherwise the software is free to use, copy, modify, merge, publish, distribute, sublicense and sell, provided no term conflicts with or creates a loophole around the three conditions above. Provided "AS IS", without warranty of any kind.

Sponsorship is welcome and buys nothing extra — see [SPONSORS.md](./SPONSORS.md). The project is free with no paid tier and no locked feature.

Attribution: Pondsi