---
title: Code review comments people like to receive
category: Professional English
difficulty: intermediate
minutes: 20
order: 10
summary: Say how important it is, talk about the code and give a reason. Phrases for asking, suggesting, blocking and praising.
related: [modal-verbs, passive-voice, discussing-bugs]
quiz:
  - q: "Which comment is the most useful?"
    options: ["This is wrong.", "Why did you do it like this???", "This rebuilds the whole list on each tick. Could we move the selector down to the item?", "Please improve."]
    answer: 2
    why: "It names the effect, points at the place and offers a way forward."
  - q: "What does “nit:” at the start of a comment tell the author?"
    options: ["It's urgent", "It's small and optional", "It's a bug", "It's a joke"]
    answer: 1
    why: "Short for “nitpick”. Labels like this save the author from guessing how serious you are."
  - q: "Someone writes “You may want to extract this.” What do they most likely mean?"
    options: ["They're guessing what you want", "They recommend that you extract it", "You have permission to", "It has been extracted"]
    answer: 1
    why: "It's a softened recommendation, common in British and American workplaces."
---
Written comments have no voice and no smile. A sentence that would sound friendly across a table can look cold on a screen. Three habits fix most of that.

## 1. Say how much it matters

Start with a label, and the author knows what to do:

- **Nit:** *this could be `final`.* (Optional.)
- **Question:** *what happens if the list is empty?* (I want to understand.)
- **Suggestion:** *we could use a sealed class here.* (Think about it.)
- **Blocking:** *this logs the access token.* (It has to change before we merge.)

## 2. Talk about the code, not the person

| Sounds like an accusation | Sounds like teamwork |
| --- | --- |
| You forgot to close the controller. | The controller isn't closed here. |
| You don't handle errors. | What should the user see if this fails? |
| Your naming is confusing. | I had to read `data2` twice. Maybe `cachedOrders`? |

*We* helps too: *Could **we** move this into the repository?*

## 3. Give the reason

*Please use `const` here* is an order. *A `const` here would stop the header from rebuilding on each scroll* is something the author can agree with and remember.

## Phrases to keep

**Asking:** *Could you walk me through this part? Is there a reason why…? Just to check my understanding: …*

**Suggesting:** *What do you think about…? Have you considered…? It might be worth…-ing… An alternative would be…*

**Disagreeing:** *I see the idea, but I'm worried about… I'm not sure this covers the case where…*

**Praising:** *Nice, this is much easier to follow. I didn't know about this API, thanks! Good catch.*

**Letting it go:** *Not a blocker. Happy either way. Feel free to do this in a follow-up.*

Praise should be specific. *Great job!* is pleasant. *Splitting this into two events makes the flow very clear* teaches as well.

## Receiving a review

- Agreeing: *Good point, fixed in 3f2a1c. You're right, I overlooked that.*
- Explaining: *I tried that first. The problem was that… I've added a comment to explain it.*
- Disagreeing: *I'd prefer to keep it as it is, because… Does that work for you?*
- Deciding to talk: *This is getting long. Shall we have a quick call?*

## Watch out for

- ~~Please, fix this.~~ → *Please fix this.* There's no comma after *please*, and it's still an order. *Could you…?* is warmer.
- *Actually* and *obviously* can sound superior: ~~Obviously this is slow.~~
- *Why didn't you…?* sounds like criticism. *Was there a reason not to…?* asks the same thing politely.

## Practice

Find three review comments you once wrote or received. Rewrite each one: label, code instead of person, reason. Say the old and the new version aloud and notice the difference in tone.
