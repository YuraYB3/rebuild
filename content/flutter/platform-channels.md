---
title: Talking to native code
category: Native Android & iOS Integration
difficulty: advanced
minutes: 35
order: 16
summary: Channels, Pigeon and FFI. Which one fits, which thread you are on, and where such integrations usually break.
related: [dart-isolates, flutter-rendering-pipeline, error-handling-results]
quiz:
  - q: "What is the main thing Pigeon adds to plain method channels?"
    options: ["Speed on the GPU", "Generated, type-safe code on both sides from one definition", "Background execution", "Support for C"]
    answer: 1
    why: "Plain channels match by string and dynamic values, so a typo is found at runtime. Pigeon turns it into a compile error."
  - q: "On which thread does a method call handler run on Android by default, and what follows?"
    options: ["A worker thread, so you may block it", "The main thread, so heavy work must be moved elsewhere", "The raster thread", "A new thread for each call"]
    answer: 1
    why: "Blocking there freezes the native interface. In current Flutter versions Dart's main isolate shares that thread, so it freezes your frames as well."
  - q: "You need to call a C++ image library many thousands of times per second. What fits best?"
    options: ["A MethodChannel", "An EventChannel", "dart:ffi", "A platform view"]
    answer: 2
    why: "FFI calls the function directly, with no message encoding and no waiting for a reply."
---
At some point a plugin doesn't exist, or it does almost what you need. The question then isn't only “how do I call native code?” but also “where will this be fragile?”

## Three ways across

| | Good for | Weak at |
| --- | --- | --- |
| Platform channels, with Pigeon | Platform APIs: sensors, payments, SDKs | Very frequent or very large messages |
| `dart:ffi`, with `ffigen` or `jnigen` | C and C++ libraries, direct Java or Objective-C calls | Callbacks from other threads, memory you manage yourself |
| Platform views | Showing a native view, such as a map | Animation and performance |

## Pigeon instead of strings

```dart
// pigeons/battery.dart: the only definition
@HostApi()
abstract class BatteryApi {
  @async
  BatteryInfo read();
}

class BatteryInfo {
  BatteryInfo({required this.level, required this.isCharging});
  int level;
  bool isCharging;
}
```

Pigeon generates the Dart class, a Kotlin interface and a Swift protocol. If you add a field, both native sides stop compiling until they handle it. With plain channels you'd find out from a crash report.

## Threads

By default, handlers are called on the platform's **main thread**. Replies to a channel must be sent from that thread too. The usual shape in Kotlin is:

```kotlin
override fun read(callback: (Result<BatteryInfo>) -> Unit) {
    scope.launch {                                   // main
        val info = withContext(Dispatchers.IO) { readSlowly() }
        callback(Result.success(info))               // main again
    }
}
```

Current Flutter versions run Dart's main isolate on the platform thread as well. A slow handler therefore delays your frames directly, even if it once seemed harmless.

From the Dart side, a call always looks asynchronous. Large values are encoded, copied and decoded. For a 10 MB image, pass a file path, or use FFI with shared memory.

## Continuous data

Use an `EventChannel` (Pigeon has `@EventChannelApi`) for a location or a sensor. Two parts of its life cycle deserve attention:

- `onListen` starts the hardware. `onCancel` must stop it, or it drains the battery in silence.
- After a hot restart, Dart forgets everything, but the native side doesn't. Make `onListen` safe to call twice.

## In real projects

- Wrap the generated API in your own class. The rest of the app shouldn't know that a channel exists, and tests can use a fake.
- Turn platform errors into your own failure types at this border. `PlatformException` with a string code shouldn't reach a bloc.
- Permissions, a missing SIM card, a tablet without telephony: ask *whether* a feature exists before you use it.

## Common mistakes

- **Replying twice, or never.** Twice crashes on Android. Never leaves a `Future` that waits forever. Check each branch, especially the error path.
- **Keeping an `Activity` in a plugin field.** It changes on rotation. Implement `ActivityAware` and clear the reference.
- **Only testing on one platform.** Integers, nulls and lists don't map to exactly the same types in Kotlin and Swift.

## Try it

Write a small Pigeon API that returns the free storage space on Android and iOS. Add a field later, and watch the compilers lead you to every place that has to change.
