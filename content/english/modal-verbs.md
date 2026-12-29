---
title: Modal verbs, from certainty to politeness
category: Modal verbs
difficulty: intermediate
minutes: 20
order: 5
summary: Must, should, might, could. How sure you are, how strongly you advise, and how careful you sound.
related: [conditionals, discussing-bugs, code-review-english]
quiz:
  - q: "The lights are off and nobody answers. “They ___ gone home.”"
    options: ["must have", "should", "can have", "must to have"]
    answer: 0
    why: "“Must have + participle” is a strong conclusion about the past, drawn from evidence."
  - q: "What is the difference between “You mustn't do it” and “You don't have to do it”?"
    options: ["None", "The first forbids; the second says it isn't necessary", "The second is stronger", "The first is about the past"]
    answer: 1
    why: "This pair can cause real misunderstandings. “You don't have to test on iOS 15” means it's optional."
  - q: "Which is the best opposite of “It must be the cache”?"
    options: ["It mustn't be the cache", "It can't be the cache", "It shouldn't be the cache", "It needn't be the cache"]
    answer: 1
    why: "For logical conclusions, the negative of “must” is “can't”. “Mustn't” is only for prohibitions."
---
Modal verbs are small words that carry a great deal of meaning. The same verb can say how *certain* you are or how *necessary* something is. The situation decides which.

## How sure are you?

From certain to unlikely, talking about the reason for a crash:

> It**'s** the cache. → It **must be** the cache. → It **should be** the cache. → It **could / might / may be** the cache. → It **can't be** the cache.

For the past, add *have* + participle:

- *Someone **must have changed** the config.* (I'm almost sure.)
- *It **might have been** a network problem.* (Possible.)
- *It **can't have been** the server; the logs are clean.* (I'm sure it wasn't.)

This is the most useful group in debugging conversations. It lets you share a theory without promising that it is true.

## How necessary is it?

- *You **must** / **have to** sign the document.* Necessary. *Must* often comes from the speaker, *have to* from a rule. In everyday speech *have to* is far more common.
- *You **should** write a test.* Good advice.
- *You **could** write a test.* One option.
- *You **don't have to** write a test.* Not necessary, but allowed.
- *You **mustn't** commit secrets.* Forbidden.

**Should have** looks back with regret or criticism: *We **should have tested** on an older phone.* It's gentle when you say *we* or *I*, and sharp when you say *you*.

## How careful do you want to sound?

| Direct | Softer |
| --- | --- |
| Can you check this? | **Could** you check this? |
| I want to discuss it. | **I'd like** to discuss it. |
| It is a problem. | It **might** be a problem. |
| You must change this. | You **may want to** change this. |

*You may want to…* and *It might be worth…* are the standard code-review way of saying “please do this”. Take them seriously when you receive them.

## Watch out for

- No *to* after a modal: ~~You must to restart it.~~ → *You must restart it.* (*Have to* and *ought to* include it.)
- No *-s*, no *don't*: ~~She cans.~~ ~~I don't can.~~
- For one success in the past, *could* doesn't work: ~~I could fix it yesterday.~~ → *I **managed to** fix it* or *I **was able to** fix it*.

## Practice

Think of something that went missing or broke. Give five theories, each with a different degree of certainty: *It must have… It might have… It can't have…*
