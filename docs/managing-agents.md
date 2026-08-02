# Managing AI agents — a cheat sheet

This guide is for you: the person who directs AI coding agents. You do not need to write code. You need to know what you want, say it clearly, and judge the result. That is a manager's job. You already do this kind of thinking in SEO work.

An **agent** is an AI assistant that can read files, write code, and run commands. This repo was built by agents, directed this same way.

## The one big idea

Agents are fast and cheap, but your judgment is the expensive part. So spend your time on three things:

- **Deciding** what to build, and what NOT to build.
- **Explaining** it so clearly that a stranger could build it.
- **Checking** the result against what you asked for.

Everything below is a way to do those three things in order.

## The flow: idea → shipped

Work moves through five steps. Each step has a prompt you can copy, paste, and adapt. The prompts work in any AI coding tool.

### Step 1 — Sharpen the idea (the interview)

Do not start by asking for code. Start by asking the agent to interview you. The agent's questions will show you what you have not decided yet.

```text
I have an idea. Before you build anything, interview me about it.
Ask me one question at a time. Ask about anything that is unclear,
missing, or could go two different ways. Challenge my assumptions.
Do not stop until you could hand this plan to a stranger and they
would build the right thing. Here is the idea: [your idea]
```

Stay in this conversation until the questions stop finding problems.

### Step 2 — Write it down (the spec)

A **spec** is a short document that says what to build and why. It is the memory of your decisions. Ask for one at the end of the interview, in the same conversation:

```text
Now write a spec from everything we discussed. Include: the problem,
the solution, a list of things a user should be able to do, the
decisions we made, and a clear "out of scope" section for what we
are NOT building. Save it as a file.
```

Read it. Fix anything wrong. The spec is yours, not the agent's.

### Step 3 — Cut it into tickets

A **ticket** is one small piece of work with a clear finish line. Small tickets matter because you can check small things. You cannot check "build the whole app".

```text
Split this spec into small tickets. Each ticket must be one complete,
testable piece — something I can see working on its own. For each
ticket write: a title, what it delivers, how I will check it is done
(a checklist), and which other tickets must be finished first.
```

The checklist is the important part. It is how you will judge the work without reading code.

### Step 4 — Build one ticket at a time

Start a **fresh conversation** for each ticket. Long conversations make agents worse — they forget, drift, and mix things up. One ticket, one conversation.

```text
Read the spec file and ticket [name]. Build only this ticket —
nothing more. Work test-first: write a failing test that shows what
should happen, then make it pass. When you are done, show me the
ticket's checklist with evidence for each item: which test proves it,
which command I can run to see it.
```

If the agent hits a problem the ticket did not predict, it should stop and ask you — not guess. You can add that rule to any prompt: "If something does not match this ticket, stop and ask me."

### Step 5 — Review before you accept

Never accept work without a review. Use a fresh conversation, so the reviewer has no memory of writing the code:

```text
Review the latest changes against ticket [name] and the spec.
Two questions: (1) Does the code do what the ticket asked — nothing
missing, nothing extra? (2) Is anything fragile, confusing, or
worse than it needs to be? List findings by importance. Do not fix
anything yet — just report.
```

Read the findings. You decide which ones matter. Then either ask for fixes, or accept.

## The loop

That is the whole system. Repeat it: pick the next ticket whose blockers are done, build it in a fresh conversation, review it, accept it. When all tickets are done, the spec is shipped.

You are the loop. The agents are the steps.

## Rules that keep you safe

- **Fresh conversation for each ticket and each review.** This is the rule people break first, and it is the one that matters most.
- **The checklist is your power.** If you cannot check it, you cannot delegate it. Rewrite vague tickets until each one has a checkable finish line.
- **Agents guess when they are stuck.** Tell them to stop and ask instead. An honest "I am stuck" is a good result.
- **Review catches what building misses.** The builder and the reviewer should never be the same conversation.
- **You can always ask "explain this to me".** Any file, any decision, any error — ask for a plain-English explanation. This repo's comments exist because someone asked for exactly that.

## When something is broken

Do not ask for a fix first. Ask for proof first:

```text
Something is wrong: [what you saw]. Before changing anything, find
a way to show the problem happening — a test or a command that fails
because of this bug. Show me that first. Then fix it, and show me
the same test passing.
```

This stops the most common failure: an agent "fixing" the wrong thing.

## This repo is the worked example

Everything above was used to build this repository. The spec became tickets, and each ticket was built and reviewed in its own conversation. The tests are the checklists. The wiki's [[gaps]] page is an honest "what we could not verify" list. Even the writing you are reading was checked by the repo's own readability tool (`npm run docs:check`).

You watched this method work. Now it is yours.
