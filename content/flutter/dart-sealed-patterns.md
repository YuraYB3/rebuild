---
title: Sealed types and exhaustive patterns
category: Dart Deep Dive
difficulty: intermediate
minutes: 25
order: 3
summary: Let the compiler tell you which cases you forgot, and stop writing `default` branches that hide bugs.
related: [bloc-state-modelling, error-handling-results, coupling-and-cohesion]
quiz:
  - q: "Why is a `default` or `_` branch risky in a switch over a sealed type?"
    options: ["It is slower at runtime", "A new subtype is swallowed silently, with no compile error", "It breaks hot reload", "Sealed types don't allow it"]
    answer: 1
    why: "Exhaustiveness checking is the main benefit. A catch-all satisfies the compiler forever, also for cases that don't exist yet."
  - q: "Where can a direct subtype of a `sealed` class be declared?"
    options: ["In any package", "In the same package", "In the same library", "Only in the same class body"]
    answer: 2
    why: "The compiler has to know every direct subtype, so all of them must live in the same library (normally the same file)."
  - q: "What does `case Order(:final total) when total > 100` do if the order's total is 80?"
    options: ["Throws", "Matches, with `total` set to null", "Doesn't match, and moves on to the next case", "Matches the type and skips the body"]
    answer: 2
    why: "The guard is part of the match. When it is false, the switch continues with the following cases."
---
A sealed class says: these are all the possibilities, and there will be no others outside this file. The compiler can then check that you handled every one.

## From “I hope” to “I know”

```dart
sealed class PaymentResult {}

final class Paid extends PaymentResult {
  Paid(this.receiptUrl);
  final Uri receiptUrl;
}

final class Declined extends PaymentResult {
  Declined(this.reason, {required this.canRetry});
  final String reason;
  final bool canRetry;
}

final class NeedsConfirmation extends PaymentResult {
  NeedsConfirmation(this.challenge);
  final Uri challenge;
}

Widget build(PaymentResult result) => switch (result) {
      Paid(:final receiptUrl) => ReceiptView(receiptUrl),
      Declined(canRetry: true, :final reason) => RetryView(reason),
      Declined(:final reason) => DeclinedView(reason),
      NeedsConfirmation(:final challenge) => ChallengeView(challenge),
    };
```

There is no `default`. When someone adds `Refunded` next month, every switch that forgot about it stops compiling. The compiler has written your to-do list.

The order matters here. The specific `canRetry: true` comes first, and the general `Declined` catches the rest. The compiler even warns you when a case can never be reached.

## Patterns beyond `switch`

Patterns also work in `if`, in `for` and in declarations. They shine where you take apart data that you don't fully trust:

```dart
if (json case {'user': {'id': final int id, 'name': final String name}}) {
  return User(id, name);
}
throw FormatException('Unexpected user payload', json);
```

This checks the shape, checks the types, and binds the values in one step. Compare it with four casts and three null checks.

Records fit well when you need to decide on two things at once:

```dart
final label = switch ((isOnline, pendingCount)) {
  (true, 0) => 'Synced',
  (true, final n) => 'Syncing $n',
  (false, 0) => 'Offline',
  (false, final n) => '$n waiting for a connection',
};
```

## Choosing a modifier

- `sealed`: a closed set of alternatives. Use it for states, results and events.
- `final`: nobody outside this library may extend or implement it.
- `interface`: others may implement it, but not inherit your code.
- `base`: others may extend it, but not pretend to be it.

You rarely need more than `sealed` and `final` in app code. The others matter when you publish a package.

## Common mistakes

- **Adding `_ =>` to silence an error.** You have just switched off the feature you came for.
- **One “state” class with ten nullable fields** next to a sealed hierarchy. Choose one model.
- **Putting behaviour in every switch.** If each subtype has one obvious answer to a question, a method on the class is simpler. Use a switch when the *caller* decides what a case means, as a widget does.

## Try it

Find an `enum` in an old project that has nullable data travelling beside it, such as `status` and `errorMessage`. Rewrite it as a sealed class, delete every `default`, and see what the compiler finds.
