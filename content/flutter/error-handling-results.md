---
title: Errors as part of the design
category: Code Quality & Best Practices
difficulty: intermediate
minutes: 25
order: 18
summary: Separate what can go wrong from what should never happen, and handle each kind in one deliberate place.
related: [dart-sealed-patterns, bloc-state-modelling, cap-of-offline-first]
quiz:
  - q: "In Dart's convention, what is the difference between `Error` and `Exception`?"
    options: ["None", "An Error signals a bug in the program; an Exception signals a situation that callers may want to handle", "Errors are asynchronous", "Exceptions can't be caught"]
    answer: 1
    why: "Don't catch a RangeError to hide it: fix the code. A lost connection isn't a bug, so it deserves a plan."
  - q: "What is wrong with `catch (e) { return []; }` in a repository?"
    options: ["It's slow", "“No results” and “it failed” now look the same, also to the user", "Lists can't be returned from catch", "Nothing"]
    answer: 1
    why: "The information is destroyed at the lowest level. The screen says “You have no orders” to someone with twenty orders and no signal."
  - q: "Why use `Error.throwWithStackTrace` when you translate an exception?"
    options: ["It's shorter", "The original stack trace stays, so the report points at the real place", "It prevents crashes", "It makes the error const"]
    answer: 1
    why: "A plain `throw` starts a new trace at the translation, and hides the line that really failed."
---
Every app has an error-handling design. In some apps somebody made it. In the others it happened, one `catch` at a time.

## Two kinds of failure

**Expected failures** are part of the world: no connection, wrong password, card declined. A user can do something about them, so they belong in the design.

**Bugs** are broken promises in your own code: a null that can't be null, an index out of range. No user can do anything about them. They should be loud, reach your crash reporting, and be fixed.

The most harmful line in many projects mixes the two:

```dart
try {
  return await _api.orders();
} catch (_) {
  return [];     // no signal? a bug in fromJson? "You have no orders."
}
```

## Make expected failures visible in the type

A sealed result tells the caller what to be ready for:

```dart
sealed class OrdersResult {}
final class OrdersOk extends OrdersResult {
  OrdersOk(this.orders);
  final List<Order> orders;
}
final class OrdersOffline extends OrdersResult {
  OrdersOffline(this.cached);
  final List<Order> cached;
}
final class OrdersSignedOut extends OrdersResult {}
```

The switch in your bloc is then complete or doesn't compile. A general `Either<Failure, T>` works too. Its weakness is that `Failure` tends to become one large family, and callers go back to handling “something went wrong”.

Exceptions remain a good choice when almost no caller can react, and a single place higher up handles them all.

## Translate at the border

Let each layer speak its own language. The repository is the right place for it, because it's the last one that knows about Dio:

```dart
Future<OrdersResult> load() async {
  try {
    final orders = await _api.orders();
    await _cache.save(orders);
    return OrdersOk(orders);
  } on DioException catch (e, stack) {
    return switch (e) {
      DioException(type: DioExceptionType.connectionError || DioExceptionType.connectionTimeout) =>
        OrdersOffline(await _cache.read()),
      DioException(response: Response(statusCode: 401)) => OrdersSignedOut(),
      _ => Error.throwWithStackTrace(OrdersUnavailable(e.response?.statusCode), stack),
    };
  }
}
```

Look at what is *not* caught. If `fromJson` throws a `TypeError`, it passes through and gets reported. That's what you want.

## The last line of defence

```dart
void main() {
  FlutterError.onError = reporter.recordFlutterError;       // build, layout, paint
  PlatformDispatcher.instance.onError = (error, stack) {    // everything uncaught
    reporter.record(error, stack);
    return true;
  };
  runApp(const App());
}
```

## Messages for people

A good message says what happened, what it means for them, and what they can do. “We couldn't send your message. It's saved and will go out when you're back online.” Compare that with “Error 503”.

## Common mistakes

- **Logging and rethrowing on every layer.** One failure becomes five log entries. Log where you handle.
- **`catch (e)` around twenty lines.** You no longer know what you expected to fail. Catch specific types, close to the call.
- **Retrying everything.** A 400 will fail again. Retry timeouts and 503s, a limited number of times.

## Try it

Search an old project for `catch (e)` and `catch (_)`. For each one, decide whether it was meant for an expected failure or hides a bug. The second pile is your list.
