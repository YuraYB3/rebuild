---
title: Talking about bugs clearly
category: Professional English
difficulty: intermediate
minutes: 20
order: 11
summary: From the first symptom to the root cause. The verbs and sentence patterns that developers really use.
related: [narrative-tenses, modal-verbs, status-updates]
quiz:
  - q: "“The app crashes every time” and “the app is crashing every time”: which sounds natural in a bug report?"
    options: ["The first: repeated behaviour takes the present simple", "The second", "Neither", "They're the same"]
    answer: 0
    why: "The present simple describes what happens regularly. The continuous is for something in progress right now."
  - q: "What does “We've ruled out the network” mean?"
    options: ["The network caused it", "We're sure that it isn't the network", "We switched off the network", "We don't know"]
    answer: 1
    why: "To rule something out is to show that it can't be the cause."
  - q: "Which word means “not every time, in no clear pattern”?"
    options: ["constantly", "intermittently", "subsequently", "eventually"]
    answer: 1
    why: "“Intermittently” is what you say about flaky behaviour. “Eventually” means “in the end”, not “possibly”."
---
Bug conversations have a fixed shape: what you see, when it happens, what you think, what you'll do. Each stage has its own language.

## 1. Describe the symptom

Use the **present simple**, because it happens every time.

- *The app **freezes** when I rotate the phone.*
- *The button **doesn't respond**.*
- *It **shows** the old price after a refresh.*

Useful verbs: ***crash** (closes), **freeze** or **hang** (stops reacting), **flicker**, **lag** (reacts late), **fail** (doesn't succeed), **leak**, **time out**, **throw** an exception.*

Say *it doesn't work* only if you go on to say how.

## 2. Say when

- *It happens **every time / intermittently / about one time in ten**.*
- *It happens **only on** older phones, **only when** the list is empty, **as soon as** I log in.*
- *I **can / can't reproduce** it. I **managed to reproduce** it on a Pixel.*
- *It **started after** the last release.*

## 3. Share a theory, with the right confidence

> *It **might be** a caching problem.* → *It **looks like** a race condition.* → *I'**m fairly sure** it's the token.* → *It **turned out to be** a time zone issue.*

*It turned out* is a phrase worth learning well. It introduces a result that wasn't expected.

## 4. Tell the search

- *First, I **checked** the logs. That **ruled out** the server.*
- *I **narrowed it down to** one widget.*
- *I **tracked it down to** a missing `await`.*
- *The **root cause** was…, and that **led to**… , which is **why**…*

## 5. Say what happens next

- *I'll **look into** it.* (I'll investigate. No promise.)
- *I'm **working on a fix**.*
- *There's a **workaround**: restart the app after login.*
- *The fix is **in review** and will **go out** tomorrow.*

## The whole thing in thirty seconds

> “Some users see an empty cart after payment. It happens intermittently, mostly on slow connections. We've ruled out the backend. It looks like a race condition: the cart refreshes before the payment is confirmed. I've got a fix, and I'd like to add a test before we release it this afternoon.”

## Watch out for

- *Bug* is for people and tickets. *Error* is the message or the exception. *Mistake* is what a person makes. *Failure* is when something stops working.
- ~~The bug is reproduced on iOS.~~ → *The bug **can be reproduced** on iOS* or *I can reproduce it on iOS*.
- *Eventually* means “in the end, after some time”. It doesn't mean “maybe”.

## Practice

Think of the strangest bug you've ever had. Tell it in one minute, using all five stages. Then tell it again to a person who doesn't write code.
