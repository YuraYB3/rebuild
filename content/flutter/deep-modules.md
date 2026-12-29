---
title: Deep modules, or when clean architecture gets thin
category: Architecture & Design Patterns
difficulty: advanced
minutes: 30
order: 7
summary: A second look at layers you know well. How to see which of them carry weight and which only pass calls along.
related: [coupling-and-cohesion, cap-of-offline-first, testing-strategy]
quiz:
  - q: "In Ousterhout's terms, what makes a module deep?"
    options: ["Many layers of inheritance", "A simple interface that hides a lot of functionality", "A large number of small classes", "Complete test coverage"]
    answer: 1
    why: "Depth compares what a module does for you with what you have to know to use it."
  - q: "A use case has one line: `return repository.getUser(id);`. What is the strongest argument for removing it?"
    options: ["It uses too much memory", "It adds an interface to learn and maintain, and hides nothing", "Use cases are deprecated", "Blocs can't call classes"]
    answer: 1
    why: "It is a shallow pass-through. You can add the layer on the day it has a decision to make."
  - q: "Which dependency rule from clean architecture stays valuable even with fewer layers?"
    options: ["Every class needs an interface", "Domain code doesn't depend on details such as Dio or Hive", "Each feature needs three folders", "Entities and models are always separate classes"]
    answer: 1
    why: "The direction of dependencies protects the rules of your app from changes in tools. The number of folders does not."
---
You know clean architecture: data, domain and presentation, with dependencies pointing inwards. This lesson asks a less comfortable question. Which of those layers are doing work?

## A cost you stop noticing

John Ousterhout describes a module as a rectangle. Its **area** is the functionality it provides. Its **top edge** is the interface: everything a caller must know, including order of calls, errors and side effects.

- A **deep** module has a short edge and a large area. `File.readAsString()` hides paths, buffers, encodings and system calls.
- A **shallow** module has an edge almost as long as the area is big. It charges you for learning it and gives little back.

Now look at a typical feature:

```dart
class GetProfile {
  GetProfile(this._repository);
  final ProfileRepository _repository;
  Future<Either<Failure, Profile>> call(String id) => _repository.getProfile(id);
}
```

To read one request, you open a bloc, a use case, a repository interface, its implementation, a data source interface and its implementation. If five of the six only forward the call, the reader pays for five files and learns nothing.

## What makes a layer earn its place

Ask what each layer **knows** that the others don't.

- A repository that decides between cache and network, merges the results, and handles expired tokens is deep. Callers see `watchProfile(id)`.
- A repository that renames `ProfileDto` to `Profile` field by field is shallow, unless the API is unstable or badly shaped.
- A use case that coordinates two repositories, or holds a business rule, is deep enough. “An order can be cancelled only within 30 minutes, unless support does it” is such a rule.

```dart
class CancelOrder {
  CancelOrder(this._orders, this._refunds, this._clock);
  final OrderRepository _orders;
  final RefundRepository _refunds;
  final Clock _clock;

  Future<CancelResult> call(OrderId id, {required bool bySupport}) async {
    final order = await _orders.get(id);
    if (!bySupport && _clock.now().difference(order.placedAt) > const Duration(minutes: 30)) {
      return const TooLate();
    }
    await _refunds.request(order.payment);
    await _orders.markCancelled(id);
    return const Cancelled();
  }
}
```

This one is worth a file, and a test.

## What to keep in any case

The **direction** of dependencies is the durable idea. Your rules shouldn't import Dio. You can keep that with two layers as well as with four. Interfaces are worth writing where there are really two implementations, or where a test needs a fake.

## Common mistakes

- **Symmetry as a goal.** “Every feature has the same nine files” is comfortable to look at. Features differ in difficulty, and their structure can too.
- **Leaking through the interface.** If a repository throws `DioException`, callers depend on Dio whatever the folders say.
- **Splitting by size.** Two classes that you always read together are one idea in two files.

## Try it

Choose a feature you once built. For each class, write one sentence: “This hides ___.” Merge the classes where you can't finish the sentence, and compare how it reads.
