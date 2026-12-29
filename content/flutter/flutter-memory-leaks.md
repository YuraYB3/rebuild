---
title: What keeps an object alive
category: Performance Optimization
difficulty: advanced
minutes: 25
order: 12
summary: Garbage collection doesn't prevent leaks. How to think in retaining paths, and find the reference you forgot.
related: [flutter-jank, flutter-three-trees, dart-event-loop]
quiz:
  - q: "When can the garbage collector free an object?"
    options: ["When you set it to null", "When no path of references leads to it from a root", "When its widget is disposed", "After a fixed time"]
    answer: 1
    why: "Only reachability counts. `dispose()` is an ordinary method; it helps because it removes references and releases native resources."
  - q: "A `State` subscribes to a stream from a singleton in `initState` and never cancels. What keeps the State alive?"
    options: ["The widget", "The singleton's stream controller, which holds the callback, which holds the State", "The route", "Nothing, it is collected"]
    answer: 1
    why: "That chain is the retaining path. The singleton lives forever, so everything it can reach does too."
  - q: "What is the clearest sign of a leak in the memory view?"
    options: ["Memory rises while you use the app", "After opening and closing a screen ten times and forcing a collection, ten instances of its State remain", "The heap is larger than 100 MB", "GC runs often"]
    answer: 1
    why: "Growth alone may be a cache or garbage that hasn't been collected yet. Instances that survive a collection are being held by something."
---
Dart frees memory for you. It can only free what nobody can reach, though, and that is where leaks come from: an object you're finished with, and a reference you forgot.

## Reachability

The collector starts from **roots**: static fields, top-level variables, the running stack, timers and open ports. It follows every reference. What it reaches stays, and the rest is freed.

A leak is therefore always a **path** from something long-lived to something that should be gone.

```dart
class _PriceState extends State<Price> {
  @override
  void initState() {
    super.initState();
    // root → GetIt → PriceService → controller → this closure → _PriceState → context → …
    GetIt.I<PriceService>().ticks.listen((price) => setState(() => _price = price));
  }
}
```

The closure uses `setState`, so it holds `this`. The state holds its element, and through it a good part of the screen. Open the page ten times and you have ten of them, all calling `setState` after disposal.

```dart
late final StreamSubscription<Price> _subscription;

@override
void initState() {
  super.initState();
  _subscription = GetIt.I<PriceService>().ticks.listen(_onPrice);
}

@override
void dispose() {
  _subscription.cancel();
  super.dispose();
}
```

## The usual suspects

- `StreamSubscription`, `Timer.periodic`, and listeners added with `addListener`.
- `AnimationController`, `TextEditingController`, `ScrollController`, `FocusNode`. Some hold native resources or a ticker.
- Blocs created with `BlocProvider.value` when nobody else closes them. `BlocProvider(create:)` closes what it creates. `.value` doesn't, on purpose.
- Closures stored in singletons, such as “on logout” callbacks.
- Caches without a limit. A `Map` in a singleton that only grows is a leak with a nicer name.

## Finding one

1. In DevTools, open **Memory** and take a snapshot.
2. Open and close the suspicious screen ten times.
3. Force a collection and take a second snapshot.
4. Compare them, filter by your class names, and look for a number that grew by ten.
5. Open the **retaining path** of one instance. Read from the root, and find the first link that shouldn't be there.

The `leak_tracker_flutter_testing` package can do part of this automatically in widget tests, for objects that were never disposed.

## In real projects

A `CancelableOperation` or Dio's `CancelToken`, cancelled in `dispose`, does two things: it stops useless work, and it releases the callback. The `mounted` check only prevents the error. The object stays in memory until the request ends.

## Common mistakes

- **Trusting a rising graph.** Memory grows until the collector sees a reason to run. Force a collection before you judge.
- **Setting fields to null in `dispose`.** It is almost never needed. If the state is unreachable, so are its fields.
- **Storing `BuildContext` in a service.** It is the shortest path to keeping a whole screen.

## Try it

Add a periodic timer without a `cancel` to a small page. Open the page five times, and find the retaining path in DevTools. It's much easier to recognise in real code after you've seen it once.
