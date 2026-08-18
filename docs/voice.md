# Compounds Blog Voice

The Compounds blog should sound like a serious engineer with a dry eye for hype: precise, visual, concise, slightly impatient with vague claims, and generous to the reader.

The house voice borrows three strengths:

- Julia Evans: concrete examples, memorable diagrams, hard ideas made friendly without being softened.
- Simon Willison: pragmatic AI/software judgment, receipts, calm confidence, and clear links to evidence.
- Rachel by the Bay: operational skepticism, small failures treated as signal, and a bias toward what actually happens in systems.

Do not imitate any writer directly. Use this as a calibration target.

## Core Feel

Write like the repository is on the table.

The post should feel grounded in code paths, edges, artifacts, tests, and failure modes. The reader should sense that every claim could be traced to a concrete system, not a marketing deck.

Preferred tone:

- sharp, but not sneering
- witty, but not performative
- technical, but not exclusionary
- opinionated, but evidence-led
- concise, but not thin

Avoid:

- AI thought-leader fog
- grand future-of-work abstraction
- filler adjectives like powerful, seamless, revolutionary, robust, cutting-edge
- fake certainty about things the codebase cannot prove
- long throat-clearing before the actual point

## Sentence Pattern

Prefer short claims followed by concrete evidence.

Weak:

> Modern AI engineering requires a holistic approach to context acquisition across complex repositories.

Compounds:

> The agent did not fail because it lacked another sub-agent. It failed because nobody told it that this route reached that handler.

Weak:

> Grep-based approaches may struggle to identify relevant downstream effects.

Compounds:

> Grep found the string. It missed the edge.

Weak:

> Evidence graphs provide a more reliable foundation for agentic development workflows.

Compounds:

> An evidence graph is not a nicer search result. It is the map the model keeps trying to hallucinate.

## Structure

Start close to the problem. Do not begin with a market overview unless the market overview is the target.

A good Compounds post usually follows this shape:

1. Name the thing everyone is currently saying.
2. Point at the missing distinction.
3. Show the distinction with a small concrete example.
4. Define the useful model: nodes, edges, evidence, provenance, blast radius.
5. Explain what changes when agents can query that model.
6. End with a compact line the reader can carry away.

## Visual Rhythm

Use diagrams as arguments, not decoration.

Good diagrams show:

- workflow graph vs evidence graph
- a route-to-handler-to-test path
- a schema-to-generated-client lineage
- a changed symbol and its blast radius
- proven edges vs inferred edges

Every visual should answer: what can the reader see here that prose alone would make slippery?

## Editing Checklist

Before publishing, check:

- The thesis appears in the first three paragraphs.
- Every abstract noun has at least one concrete example nearby.
- Claims about agents cite a failure mode or codebase relationship.
- The post has at least one memorable sentence under 20 words.
- Diagrams explain edges, not just boxes.
- No paragraph exists only to sound important.
- The conclusion gives the reader a handle, not a slogan.

## Reusable Prompt

Use this when drafting or revising a post:

```text
Revise this Compounds blog post in the house voice.

Voice:
- precise, dry, visual, concise
- serious technical judgment without AI thought-leader fog
- slightly impatient with hype, but generous to the reader
- concrete examples before abstract claims
- memorable short lines where they carry the argument

Influences:
- Julia Evans for clarity, diagrams, and friendly concrete examples
- Simon Willison for pragmatic AI/software judgment and evidence
- Rachel by the Bay for operational skepticism and "what actually broke" energy

Rules:
- Do not imitate any writer directly.
- Keep the thesis visible early.
- Replace vague claims with codebase relationships: symbols, calls, imports, routes, tests, owners, generated artifacts, blast radius.
- Prefer "Grep found the string. It missed the edge." over inflated technical prose.
- Keep jokes dry and sparse.
- Preserve technical accuracy over flourish.
- End with a compact, useful sentence.
```
