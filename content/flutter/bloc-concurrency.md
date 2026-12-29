---
title: Event transformers and races in BLoC
category: BLoC & State Management
difficulty: advanced
minutes: 30
order: 9
summary: Events are handled concurrently by default. Four transformers, and the bugs each of them prevents.
related: [bloc-state-modelling, dart-event-loop, testing-strategy]
quiz:
  - q: "A search bloc uses the default transformer. The user types “a”, then “ab”. The response for “a” arrives last. What is shown?"
    options: ["Results for “ab”", "Results for “a”", "Nothing", "An error"]
    answer: 1
    why: "Handlers run concurrently, and the slowest one emits last. `restartable()` cancels the earlier handler."
  - q: "Which transformer suits a “Pay” button?"
    options: ["restartable", "concurrent", "droppable", "Any with a debounce"]
    answer: 2
    why: "`droppable()` ignores new events while one is running, so a double tap can't start a second payment."
  - q: "`restartable()` cancels a handler that is waiting for an HTTP request. What happens to the request?"
    options: ["It is always aborted", "It continues unless you cancel it, and its emits are ignored", "It is sent again", "The bloc closes"]
    answer: 1
    why: "Dart can't stop a future from outside. The emitter is cancelled. For a real abort, pass a Dio `CancelToken` and cancel it."
---
Since version 7.2, `on<Event>` handlers in a bloc run **concurrently** by default. Many people assume they queue up. That difference is the source of bugs that appear only on slow networks.

## The race

```dart
on<QueryChanged>((event, emit) async {
  emit(const SearchLoading());
  final results = await _repository.search(event.query);
  emit(SearchLoaded(results));
});
```

Type “fl” and then “flutter”. Two handlers are running. If the server needs longer for “fl”, its results arrive last and replace the right ones. In a demo with fast Wi-Fi this never happens.

## Four policies

The `bloc_concurrency` package gives names to the choices:

- `concurrent()`: all at the same time. The default. For events that are independent, such as liking different posts.
- `sequential()`: one after another, in order. For changes that build on each other, such as adding and removing items.
- `restartable()`: only the latest counts. For search, filters and refreshes.
- `droppable()`: ignore new events while busy. For submitting, paying and loading the next page.

```dart
EventTransformer<E> debounceRestartable<E>(Duration duration) =>
    (events, mapper) => restartable<E>().call(events.debounce(duration), mapper);

SearchBloc(this._repository) : super(const SearchInitial()) {
  on<QueryChanged>(
    _onQueryChanged,
    transformer: debounceRestartable(const Duration(milliseconds: 300)),
  );
}
```

(`debounce` here comes from `stream_transform`.) Now short pauses don't cause a request, and an old response can't win.

## A detail that surprises people

A transformer applies to **one `on` registration**. If `ItemAdded` and `ItemRemoved` are registered separately, both with `sequential()`, each has its own queue. They can still overlap with each other. To put them in one queue, register the shared base type once:

```dart
on<CartEvent>(
  (event, emit) => switch (event) {
    ItemAdded() => _onAdded(event, emit),
    ItemRemoved() => _onRemoved(event, emit),
  },
  transformer: sequential(),
);
```

With a sealed `CartEvent`, the compiler also checks that no event is forgotten.

## Streams

Use `emit.forEach` to follow a repository stream. It ties the subscription to the handler, so you don't have to store and cancel it yourself. Combined with `restartable()`, a new “start watching” event replaces the old subscription.

```dart
on<WatchStarted>(
  (event, emit) => emit.forEach(
    _repository.watch(event.id),
    onData: OrderLoaded.new,
    onError: (error, _) => OrderFailed(error),
  ),
  transformer: restartable(),
);
```

## Common mistakes

- **Calling `emit` in a callback after the handler has returned.** The bloc throws. Await the work, or use `emit.forEach`.
- **`droppable()` on a refresh** that must include the newest filter. The event with the new filter is the one that gets dropped.
- **Solving races with a boolean** such as `if (_isLoading) return;`. It works until an exception skips the line that resets it.

Cubit has no transformers. If you need one, that is the moment to move to Bloc.

## Try it

Write a fake repository in which short queries take longer than long ones. Write a test that fails with the default transformer and passes with `restartable()`.
