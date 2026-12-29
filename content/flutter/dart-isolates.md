---
title: Isolates and the cost of a message
category: Dart Deep Dive
difficulty: advanced
minutes: 35
order: 2
summary: When a second isolate really helps, what crossing the border costs, and how to tell the difference before you write the code.
related: [dart-event-loop, flutter-jank, platform-channels]
quiz:
  - q: "What normally happens to a large list of objects when you send it with `SendPort.send`?"
    options: ["Both isolates share it", "It is copied, and the copying takes time in proportion to its size", "It is always moved for free", "It is turned into JSON"]
    answer: 1
    why: "Isolates share no mutable memory, so the object graph is copied. Some deeply immutable values can be shared, and `Isolate.exit` can hand over the final result without a copy."
  - q: "Why is `Isolate.run` cheap when it returns a large result?"
    options: ["It compresses the result", "The worker ends with `Isolate.exit`, which transfers the result instead of copying it", "It runs on the main isolate", "It returns only a pointer to a file"]
    answer: 1
    why: "The worker isolate is about to disappear, so nobody else can change its memory. The runtime can hand the result over in constant time after checking that it may be sent."
  - q: "Which job is the worst candidate for an isolate?"
    options: ["Resizing a 12-megapixel photo", "Parsing a 10 MB JSON file", "Waiting for an HTTP response of 2 KB", "Computing a checksum of a large file"]
    answer: 2
    why: "Waiting is not work. The event loop already waits for the network without blocking anything, so an isolate only adds overhead."
---
An isolate is Dart's unit of parallelism: its own memory, its own event loop, and no shared mutable state. There are no locks because there is nothing to lock. The price is that everything crossing the border has to be sent.

## The border is the design

When you send a message, the receiver gets a **copy** of the object graph. The sender does the copying, and that means the main isolate does it when the main isolate is the sender. If you pass a list of a million objects to a worker, you can drop frames before the worker has even started.

There are exceptions worth knowing:

- Strings, numbers and deeply immutable constants can be shared.
- `TransferableTypedData` moves raw bytes without the copy.
- `Isolate.exit(port, result)` hands over the result as the isolate dies. `Isolate.run` does this for you.

So the ideal job has a **small input and a heavy computation**. The result can be large, because the way back is cheap.

```dart
// Good: a path goes in, the heavy work stays inside, the result is handed over.
Future<List<Product>> loadCatalog(String path) => Isolate.run(() async {
      final text = await File(path).readAsString();
      final json = jsonDecode(text) as List<dynamic>;
      return [for (final j in json) Product.fromJson(j as Map<String, dynamic>)];
    });
```

Compare that with reading the file on the main isolate and sending the whole string across. It looks almost the same and does more work where you can least afford it.

## One-off or long-lived?

`Isolate.run` starts a new isolate each time. That costs somewhere around a few milliseconds on a phone, plus some memory. It's fine for work that happens now and then.

If you do many small jobs, such as decoding thumbnails while the user scrolls, keep one worker alive and send it messages through a `SendPort`. Match requests to responses with an id, and remember to handle the case where the worker dies.

```dart
class Decoder {
  Decoder._(this._commands, this._responses) {
    _responses.listen((message) {
      final (int id, Uint8List pixels) = message as (int, Uint8List);
      _pending.remove(id)?.complete(pixels);
    });
  }
  final SendPort _commands;
  final ReceivePort _responses;
  final _pending = <int, Completer<Uint8List>>{};
  var _nextId = 0;

  Future<Uint8List> decode(Uint8List bytes) {
    final completer = Completer<Uint8List>.sync();
    final id = _nextId++;
    _pending[id] = completer;
    _commands.send((id, bytes));
    return completer.future;
  }
}
```

## In real projects

- Parsing large API responses. As a rough rule, measure when a response is over a few hundred kilobytes.
- Encryption, compression, image processing, and searching a large list on the device.
- Plugins in a worker isolate need `BackgroundIsolateBinaryMessenger.ensureInitialized(token)` before the first call. The token comes from `RootIsolateToken.instance` on the main isolate.

## Common mistakes

- **Capturing too much.** The closure you give to `Isolate.run` takes its captured variables with it. A closure that mentions one field captures `this`, and may pull a whole bloc across, or fail with an “illegal argument in isolate message” error. Copy what you need into a local variable first.
- **Using an isolate for waiting.** Network calls and database queries through a plugin already happen elsewhere.
- **Not measuring.** On a small input, starting the isolate costs more than the work.
- **Expecting it on the web.** Dart on the web has no isolates of this kind. `compute` runs there on the same thread.

## Try it

Take a place in an old project where you parse JSON. Record a profile-mode trace in DevTools with and without `Isolate.run`. Look for the point where the size makes the isolate worth it.
