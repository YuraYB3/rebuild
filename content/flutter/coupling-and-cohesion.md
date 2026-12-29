---
title: Coupling, cohesion and what SOLID was trying to say
category: Software Engineering Principles
difficulty: intermediate
minutes: 25
order: 17
summary: Two older ideas that explain the famous five letters, and give you better words for code review.
related: [deep-modules, testing-strategy, error-handling-results]
quiz:
  - q: "Two classes don't import each other, but both parse the same date format by hand. Are they coupled?"
    options: ["No, there's no import", "Yes: if the format changes, both must change together", "Only if they share a folder", "Only at runtime"]
    answer: 1
    why: "Coupling is about change, not about imports. This kind is worse because nothing in the code shows it."
  - q: "What does “single responsibility” mean in Robert Martin's later wording?"
    options: ["A class has one method", "A module answers to one group of people who may ask for changes", "A file has fewer than 100 lines", "A class has one dependency"]
    answer: 1
    why: "It's about reasons to change. If accounting and marketing both ask for changes in the same class, their requests will collide."
  - q: "Two code fragments look the same but belong to different business rules. What is usually best?"
    options: ["Extract a shared function at once", "Leave them apart until they turn out to be the same idea", "Add a boolean parameter", "Use inheritance"]
    answer: 1
    why: "Similar text isn't the same knowledge. A wrong abstraction ties two rules together, and is harder to undo than a copy."
---
SOLID is often learned as five definitions to recite. Two ideas from the 1970s, **coupling** and **cohesion**, explain why the five exist and when to ignore them.

## The two ideas

**Coupling** is how much you must change *here* because something changed *there*.

**Cohesion** is how much the things in one place belong together.

You want high cohesion inside a module and low coupling between modules. Put differently: **what changes together should live together**, and what changes separately should be separate.

## Kinds of coupling, from mild to painful

1. **By data.** I pass you a value. This is normal and healthy.
2. **By a shared type.** We both use `Order`. Fine until one of us wants to change it.
3. **By control.** I pass `isAdmin: true`, and you behave differently. I now know about your insides.
4. **By time.** You must call `init()` before `load()`, and nothing in the types says so.
5. **By hidden knowledge.** We both know that `status == 3` means “shipped”.

You can often move a dependency up this list:

```dart
// 4: by time. Forgetting init() fails at runtime.
final player = AudioPlayer();
await player.init();
player.play(track);

// 1: by data. You can't have a player that isn't ready.
final player = await AudioPlayer.create();
player.play(track);
```

```dart
// 3: by control.
void showPrice(Product p, {bool isWholesale = false}) { … }

// 1: by data. The caller decides which price, and this only formats.
void showPrice(Money price) { … }
```

## Back to SOLID

- **S**ingle responsibility is cohesion. Group what changes for the same reason.
- **O**pen/closed and **D**ependency inversion are ways of cutting coupling where you *expect* change.
- **L**iskov substitution asks that a subtype keeps its promises. A `ReadOnlyList` that extends `List` and throws in `add` doesn't.
- **I**nterface segregation says: don't make me depend on methods I don't use.

Each has a cost. An interface with a single implementation, “in case we need another”, buys flexibility you may never use, and every reader pays for it today.

## Duplication or a wrong abstraction?

DRY is about *knowledge*, not text. Two validators that both check for “at least 8 characters” may follow two different rules, one for passwords and one for invitation codes. Merge them, and next month you add a parameter. The month after, you add a second one. Sandi Metz put it this way: duplication is far cheaper than the wrong abstraction.

A useful habit is to wait for the third occurrence, and then ask whether they would all change for the same reason.

## In a code review

These words make comments more precise and less personal:

- “This couples the widget to the API's error codes. Could the repository translate them?”
- “These two always change together. Shall we move them into one file?”

## Try it

Open the history of an old project and look at one larger commit. Which files changed together although they live far apart? You are looking at coupling that no diagram shows.
