---
title: Explaining architecture out loud
category: Professional English
difficulty: advanced
minutes: 25
order: 9
summary: A four-step order and the phrases that carry it, for a whiteboard, an interview or a call.
related: [conditionals, linking-ideas, job-interview-stories, deep-modules]
quiz:
  - q: "What should come first when you explain a system?"
    options: ["The folder structure", "The problem it solves, in one sentence", "The list of packages", "The history of the project"]
    answer: 1
    why: "Listeners need a purpose to hang the details on. Without it, every detail seems equally important."
  - q: "Which phrase signals a trade-off honestly?"
    options: ["It's perfect because…", "The downside is…, but we accept that because…", "There are no problems with…", "Everybody does it…"]
    answer: 1
    why: "Naming the cost and the reason shows judgement, and it's what interviewers listen for."
  - q: "“The repository sits ___ the bloc and the API.”"
    options: ["among", "between", "through", "besides"]
    answer: 1
    why: "“Between” for two separate things, and “among” for a group."
---
You can draw the diagram. The difficulty is speaking while you draw. A fixed order frees your mind for the English.

## Four steps: why, what, how, but

**1. Why: the problem in one sentence.**

> “The app has to work in warehouses where there's often no signal.”

**2. What: the big pieces.** Three to five, no more.

> “At a high level, there are three parts: the interface, a local database, and a sync service.”

**3. How: follow one example through the system.**

> “Let's say a worker scans a box. First, the scan is saved locally. The screen updates straight away. In the background, the sync service picks it up and sends it to the server.”

**4. But: the trade-offs.**

> “The downside is that two people may see different numbers for a while. We accept that, because waiting for the network would be worse.”

One example followed from start to finish is worth more than a complete list of classes.

## Useful verbs

Architecture English lives on its verbs. Replace *is* and *has* with something precise:

- **Position:** *X **sits between** A and B. X **sits on top of** Y.*
- **Responsibility:** *X **is responsible for**… X **handles**… X **takes care of**…*
- **Movement:** *X **passes** the data **to** Y. Y **returns**… X **listens to**… The request **goes through**…*
- **Knowledge:** *X **doesn't know about** Y. X **depends on** Y. X **exposes** a simple interface. X **hides** the details of…*

## Guide the listener

- Starting: *Let me give you the big picture first.*
- Moving on: *That brings us to the data layer.*
- Zooming in: *If we look more closely at…*
- Checking: *Does that make sense so far? Shall I go deeper into this part?*
- Parking a question: *Good question. I'll come back to that in a minute.*
- Returning: *Going back to what I said about…*

## For someone without a technical background

Use a comparison, and say where it stops being true:

> “Think of the cache as a notebook on your desk. It's quicker than walking to the archive. The risk is that the notebook is out of date, so we check the archive every few minutes.”

## Sound natural

- Say *for example* or *let's say*, not *e.g.* aloud.
- *Database* has its stress at the start: **DA**-ta-base. *Architecture* is **AR**-ki-tek-cher. *Cache* sounds exactly like *cash*. *Queue* sounds like the letter Q.

## Practice

Explain an app you've built in three minutes, using the four steps. Record it. On the second try, leave out every sentence that didn't help. You'll probably end up at two minutes, and it will be better.
