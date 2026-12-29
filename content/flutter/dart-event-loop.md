---
title: The event loop, precisely
category: Dart Deep Dive
difficulty: intermediate
minutes: 25
order: 1
summary: Why awaiting something doesn't make it parallel, and in which order Dart really runs your code.
related: [dart-isolates, flutter-jank, bloc-concurrency]
quiz:
  - q: "`main` calls `Future(() => print('A'))`, then `scheduleMicrotask(() => print('B'))`, then `print('C')`. What is printed?"
    options: ["A, B, C", "C, A, B", "C, B, A", "B, C, A"]
    answer: 2
    why: "Synchronous code runs to the end first (C). Then the microtask queue is emptied (B). Only then does the loop take the next event (A)."
  - q: "What does `await` do when the future has already completed?"
    options: ["It continues synchronously, with no gap", "It still suspends, and continues in a later microtask", "It blocks the isolate for one event", "It throws a StateError"]
    answer: 1
    why: "`await` always gives control back. The rest of the function is scheduled as a microtask, so other code can run in between, even for a completed future."
  - q: "A JSON string of 8 MB is parsed inside an `async` function. Why does the animation still stutter?"
    options: ["`async` functions run on a slower thread", "jsonDecode uses a timer internally", "The parsing is synchronous and holds the isolate until it finishes", "Futures are cancelled during animations"]
    answer: 2
    why: "`async` only allows a function to pause at an `await`. The parsing itself has no pause, so no frame can be built until it ends."
---
You use `async` and `await` every day. This lesson is about what they promise, and what they don't.

## One thread, two queues

A Dart isolate runs your code on a single thread of execution. It has two queues:

- The **microtask queue** holds short follow-up work, such as the code after an `await` or a `then` callback.
- The **event queue** holds everything from outside: timers, I/O results, taps, and the signal to draw a frame.

The loop is simple. Run the current code until it finishes. Empty the *whole* microtask queue. Take *one* event. Repeat.

```dart
void main() {
  print('1');
  Future(() => print('5: event'));
  Future.value().then((_) => print('3: microtask'));
  scheduleMicrotask(() => print('4: microtask'));
  print('2');
}
```

Two consequences matter in practice. Synchronous code can't be interrupted, so nothing else happens until it returns. And microtasks jump ahead of events, so a microtask that keeps scheduling new microtasks freezes the app: the loop never reaches the event that would draw the next frame.

## What `await` really does

`await` splits a function in two. Everything after it becomes a callback that runs when the future completes. The function returns to its caller at the first `await`, and everything *before* that point runs synchronously.

```dart
Future<void> load() async {
  emit(Loading());              // runs immediately, in the caller's turn
  final user = await api.me();  // suspends here
  emit(Loaded(user));           // a later turn: the world may have changed
}
```

The last comment is the important one. Between those two lines the user can close the screen, log out, or start the same request again. Every `await` is a place where your assumptions can expire.

## In real projects

- **Two requests that don't depend on each other** should start together. `await a(); await b();` runs them one after the other. A record with `.wait` runs them side by side and keeps the types: `final (user, feed) = await (api.me(), api.feed()).wait;`
- **After an `await` in a widget**, check `if (!context.mounted) return;` before you use the context.
- **Long synchronous loops** can give the loop a chance to draw with `await Future<void>.delayed(Duration.zero)` every few hundred items. A better answer is usually an isolate.

## Common mistakes

- **Treating `async` as “in the background”.** Heavy work in an `async` function blocks the interface exactly as it would without the keyword.
- **Forgetting an `await`.** The error from that future then has no handler. It escapes your `try/catch` and lands in the zone's error handler. Turn on the `unawaited_futures` lint, and write `unawaited(...)` when you mean it.
- **Awaiting inside a loop** when the items are independent. Ten requests of 200 ms take two seconds instead of about 200 ms.

## Try it

Write down the output of the first example before you run it. Then add `await null;` between two `print` calls in an `async` function, and predict where the second one lands.
