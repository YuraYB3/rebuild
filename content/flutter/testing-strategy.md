---
title: Tests that let you change code
category: Testing
difficulty: intermediate
minutes: 30
order: 13
summary: Test behaviour at the right border, prefer fakes to mocks, and take control of time.
related: [deep-modules, bloc-concurrency, coupling-and-cohesion]
quiz:
  - q: "You rename a private method and twelve tests fail, but the app works. What does that say?"
    options: ["The refactoring was wrong", "The tests are tied to the implementation, not to behaviour", "You need more tests", "Mocks are out of date"]
    answer: 1
    why: "A test should fail when behaviour changes. If it fails on every refactoring, it makes change more expensive instead of safer."
  - q: "What is the difference between a fake and a mock?"
    options: ["None", "A fake is a simple working implementation; a mock is told what to answer and records how it was called", "Fakes are generated", "Mocks are only for blocs"]
    answer: 1
    why: "With a fake, you check the result. With a mock, you often check the conversation, and that ties the test to one way of doing things."
  - q: "How do you test a 300 ms debounce without waiting?"
    options: ["Set the duration to zero in production", "Use `fakeAsync` and move the clock forward with `elapse`", "Skip the test", "Use a longer timeout"]
    answer: 1
    why: "`fakeAsync` replaces timers with a clock you control, so the test is instant and always gives the same result."
---
The point of a test suite isn't coverage. It is the feeling that you can change something on Friday afternoon. That depends less on *how many* tests you have and more on *where* they stand.

## Test at a border

Choose a border that stays stable while the inside changes. In a Flutter app these are good ones:

- **A bloc with a fake repository.** Events go in, states come out.
- **A repository with a fake HTTP adapter and an in-memory database.** Here you check caching, errors and mapping together.
- **A screen with a real bloc and a fake repository.** The test taps and reads as a person would.

A test for each class separately, with everything around it mocked, mostly proves that the code is written the way it's written.

## Fakes over mocks

```dart
class FakeOrders implements OrderRepository {
  final _orders = <OrderId, Order>{};
  Object? failWith;

  @override
  Future<Order> get(OrderId id) async {
    if (failWith case final error?) throw error;
    return _orders[id] ?? (throw OrderNotFound(id));
  }

  @override
  Future<void> save(Order order) async => _orders[order.id] = order;
}
```

Twenty lines, usable in every test, and it behaves like the real thing: what you save, you can read. If the bloc later calls `get` twice, or saves in a different order, the tests don't care.

Keep mocks for cases where the **call itself** is the behaviour, such as “analytics receives `checkout_completed` once”.

## Control time

```dart
test('searches once after typing stops', () {
  fakeAsync((async) {
    final repository = CountingSearch();
    final bloc = SearchBloc(repository);

    bloc.add(const QueryChanged('f'));
    async.elapse(const Duration(milliseconds: 100));
    bloc.add(const QueryChanged('fl'));
    async.elapse(const Duration(milliseconds: 300));

    expect(repository.queries, ['fl']);
    bloc.close();
    async.flushMicrotasks();
  });
});
```

For “now”, use the `clock` package. `clock.now()` returns the real time in the app, and whatever you choose inside `withClock`. A test that depends on the real date will fail one day, usually on 29 February.

## In widget tests

- `pump()` builds one frame. `pump(duration)` moves the clock. `pumpAndSettle()` waits until no frames are scheduled, and **times out on an endless animation** such as a spinner.
- Find things the way a user does: `find.text('Pay')`, `find.bySemanticsLabel('Close')`. If you can't find a button without a key, a screen reader probably can't either.
- **Golden tests** compare pixels. They suit a design system. For whole pages they break too often. Fonts differ between systems, so create the images on one platform only.

## Common mistakes

- **Testing the framework.** You don't need a test that `Text('Hi')` shows “Hi”.
- **One test with nine expectations.** When it fails, you have to investigate instead of read.
- **Ignoring a flaky test.** It is either a badly written test or a real race condition, and the second kind is valuable.

## Try it

Take a test that uses `verify(...).called(1)`. Rewrite it with a fake and check the final state. Then refactor the code underneath, and notice which version survives.
