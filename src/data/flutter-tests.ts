import type { TestItem } from "./grammar-tests";

type Row = [q: string, options: string[], why: string, code?: string];

/** Uses the same category names as the lessons, so both kinds of question can be mixed. */
const BANK: Record<string, Row[]> = {
  "Dart Deep Dive": [
    ["In which order does this print?", ["A D C B", "A B C D", "A C D B", "A D B C"], "Synchronous code runs first. Then the microtask queue is emptied, and only then the event queue, where the zero timer waits.", "print('A');\nTimer.run(() => print('B'));\nscheduleMicrotask(() => print('C'));\nprint('D');"],
    ["What does this print?", ["1 3 2", "1 2 3", "3 1 2", "2 1 3"], "An async function runs synchronously up to its first await. The rest continues later, after the caller has gone on.", "Future<void> f() async {\n  print(1);\n  await null;\n  print(2);\n}\n\nvoid main() {\n  f();\n  print(3);\n}"],
    ["What does this print?", ["true false", "true true", "false false", "false true"], "Identical const expressions are canonicalised to one object. The list literal without const creates a new object each time.", "print(identical(const [1], const [1]));\nprint(identical([1], [1]));"],
    ["What does this print?", ["start 1 2 end", "start end 1 2", "1 2 start end", "start end"], "Iterable.map is lazy. The callback runs only when something, here toList, asks for the elements.", "final r = [1, 2].map((x) {\n  print(x);\n  return x * 2;\n});\nprint('start');\nr.toList();\nprint('end');"],
    ["What is the difference between `final` and `const` for a variable?", ["`final` is set once at run time, `const` must be known at compile time", "`const` can be changed later, `final` can't", "They are the same", "`final` is only for classes"], "A const value is also deeply immutable. A final variable can still point to a mutable object, such as a list."],
    ["What happens when a `late final` field without an initialiser is read before it is set?", ["A LateInitializationError is thrown", "It returns null", "The code doesn't compile", "It returns the default value of its type"], "`late` moves the check from compile time to run time. You promise to set the field before reading it."],
    ["What does an extension type give you?", ["A compile-time wrapper around another type, with no extra object at run time", "A new subclass at run time", "A mixin with state", "A faster kind of List"], "The wrapper exists only for the type system. It is useful for ids, because a UserId can't be passed where an OrderId is expected."],
    ["Which stream allows more than one listener?", ["A broadcast stream", "A single-subscription stream", "Any stream", "Only a stream from a file"], "Listening twice to a single-subscription stream throws a StateError. A broadcast stream doesn't keep events for late listeners."],
  ],
  "Flutter Internals": [
    ["Which object does `BuildContext` stand for?", ["The Element of the widget in the tree", "The RenderObject", "The State object", "The nearest MaterialApp"], "Element implements BuildContext. That is why a context knows its place in the tree and can look up its ancestors."],
    ["When does Flutter keep an Element and give it a new widget?", ["When runtimeType and key are the same as before", "When the widget is const only", "Never, it always makes a new Element", "When the widgets have the same size"], "That is Widget.canUpdate. If either differs, the old element is removed together with its State."],
    ["A Container with width 100 fills the whole screen. Why?", ["Its parent gives tight constraints", "Container ignores width", "It needs a color", "The device has a high pixel ratio"], "Constraints go down. With tight constraints the child has only one possible size. Put it in a Center or Align to loosen them."],
    ["What happens when you call setState in `build`?", ["An exception, because the widget is already being built", "Nothing", "The app gets faster", "Only the child is rebuilt"], "Build has to be free of side effects. Schedule the change after the frame, or make it in response to an event."],
    ["Why does a list item keep the wrong checkbox state after sorting?", ["The items have no keys, so State is matched by position", "ListView doesn't support sorting", "setState wasn't awaited", "The checkbox is const"], "Without keys, the element at position 0 stays there and only receives a new widget. A ValueKey with the item's id moves the State along."],
    ["Which lifecycle method runs when an InheritedWidget that the State depends on changes?", ["didChangeDependencies", "initState", "didUpdateWidget", "deactivate"], "It also runs once after initState. didUpdateWidget is for a new widget from the parent."],
    ["What does “ListView inside Column” usually throw?", ["Vertical viewport was given unbounded height", "RangeError", "StackOverflowError", "Nothing, it works"], "A Column gives its non-flexible children unlimited height, and a scrollable wants to be as tall as possible. Expanded gives it a limit."],
  ],
  "BLoC & State Management": [
    ["What is the main difference between Cubit and Bloc?", ["Cubit is called with methods, Bloc receives events", "Cubit can't emit states", "Bloc works only with streams from the server", "Cubit is only for tests"], "Both expose a stream of states. Events give Bloc a record of what happened, and allow event transformers such as debounce."],
    ["A Cubit emits a state equal to the current one. What happens?", ["Listeners get nothing", "The UI rebuilds", "An exception is thrown", "The Cubit closes"], "emit ignores a state that equals the current one. So if you change a list inside the same object and emit it again, nothing updates."],
    ["Where does a one-time action such as a snack bar belong?", ["BlocListener", "BlocBuilder", "The build method", "The Bloc's constructor"], "The builder can run many times for one state. The listener is called once for each change."],
    ["What does `buildWhen` do?", ["Decides if the builder runs for a new state", "Decides if the state is emitted", "Delays the state", "Closes the bloc"], "The state still changes. Only the rebuild of this widget is skipped."],
    ["In Provider, what does `context.read` do that `context.watch` doesn't?", ["It gets the value without subscribing to changes", "It creates a new value", "It works only in initState", "It rebuilds the parent"], "Use read in callbacks, and watch or select in build."],
    ["A state object holds a `List` that you change with `add`. Why is that risky?", ["The old and the new state share one list, so comparison finds no difference", "Lists can't be part of a state", "add is asynchronous", "It leaks memory"], "Create a new list: `[...state.items, item]`. Then equality and history both work."],
  ],
  "Performance Optimization": [
    ["How long does a frame have on a 120 Hz screen?", ["About 8 ms", "About 16 ms", "About 33 ms", "120 ms"], "1000 / 120 is about 8.3 ms, shared by building, layout, painting and rasterising."],
    ["Which build mode is right for measuring performance?", ["Profile mode on a real device", "Debug mode on an emulator", "Debug mode on a real device", "Any mode"], "Debug mode runs with JIT and extra checks, so its numbers mean little."],
    ["When does `RepaintBoundary` help?", ["When a small part repaints often and the rest doesn't change", "Around every widget", "When layout is slow", "When the app uses too much network"], "It gives the part its own layer. Each layer costs memory, so putting it everywhere makes things worse."],
    ["Why is `ListView.builder` better for long lists?", ["It builds only the items that are near the screen", "It uses another thread", "It caches all the items", "It needs no keys"], "ListView with children creates every widget at once, even those nobody will scroll to."],
    ["Decoding a 5 MB JSON file causes jank. What helps?", ["Decode it in another isolate", "Put await before jsonDecode", "Use a Future.microtask", "Call setState less often"], "jsonDecode is synchronous CPU work. An await doesn't move it off the main isolate."],
    ["Why is `Opacity` in an animation often replaced with `FadeTransition`?", ["FadeTransition changes the layer without rebuilding the widget on each tick", "Opacity can't be animated", "FadeTransition uses less memory for images", "Opacity works only on iOS"], "With Opacity inside an AnimatedBuilder, the widget is rebuilt for each frame. FadeTransition listens to the animation in its render object."],
  ],
  "Testing": [
    ["What is the difference between `pump` and `pumpAndSettle`?", ["pump builds one frame, pumpAndSettle repeats until no frames are scheduled", "pump is asynchronous, pumpAndSettle isn't", "pump is only for golden tests", "There is none"], "With an endless animation, such as a progress indicator, pumpAndSettle times out."],
    ["Which test replaces the network but still runs real widgets?", ["A widget test with a fake repository", "A golden test only", "An integration test on a device farm", "Static analysis"], "It runs without a device in a fraction of a second, and covers how the UI reacts to loading, success and error."],
    ["What does a golden test compare?", ["A rendered image with a saved image", "Two JSON files", "API responses", "Code coverage"], "Fonts and platforms can change the pixels, so golden files should be made in the same environment as CI."],
    ["Fake or mock: when is a fake better?", ["When you care about the result, and not about which methods were called", "When the class is final", "Always in integration tests", "When there is no interface"], "A fake is a small working implementation. Tests with many verify calls break with each refactoring."],
  ],
  "Architecture & Design Patterns": [
    ["Why should the domain layer not import Flutter?", ["So that business rules can be tested and changed without the UI", "Flutter is too slow", "Dart forbids it", "It makes the app smaller"], "Dependencies point inwards: UI and data know the domain, and the domain knows neither."],
    ["What is the Repository pattern for?", ["Hiding where data comes from behind an interface that the domain owns", "Storing the widgets", "Replacing state management", "Making HTTP calls faster"], "The rest of the app doesn't need to know if the data came from the network, the cache or a test."],
    ["What is wrong with a service locator that is called deep inside business code?", ["The dependencies are hidden, so you can't see them from the constructor", "It is slower than HTTP", "It doesn't work with async", "Nothing"], "Passing dependencies through the constructor makes them visible and easy to replace. A locator is fine at the edge, where the app is assembled."],
    ["Two devices edit the same record offline. What does “last write wins” do?", ["Keeps the newest edit and loses the other", "Merges both edits", "Asks the user", "Rejects both"], "It is simple, and good enough for many fields. For long texts you may need to keep both versions."],
  ],
  "Advanced UI & Animations": [
    ["When do you need an explicit animation?", ["When you control its start, direction or repetition yourself", "When you change a color once", "Always", "When the widget is stateless"], "For a simple change from A to B, an implicit widget such as AnimatedContainer is enough."],
    ["What does `vsync` in AnimationController do?", ["Ties ticks to the screen's frames and stops them when the widget is off screen", "Sets the duration", "Runs the animation in an isolate", "Syncs with the server"], "It comes from a TickerProvider, usually SingleTickerProviderStateMixin."],
    ["What must `shouldRepaint` in a CustomPainter return?", ["true when the new painter would draw something different", "Always true", "Always false", "true when the size is zero"], "Always true repaints too often. Always false leaves an old picture on the screen."],
    ["What do slivers allow?", ["Several scrollable parts in one shared scroll view", "Faster HTTP", "Scrolling without a controller only", "Images with transparency"], "A CustomScrollView puts a collapsing app bar, a grid and a list into one scroll position."],
  ],
  "Native Android & iOS Integration": [
    ["Which channel suits a continuous flow of sensor values?", ["EventChannel", "MethodChannel", "BasicMessageChannel with one reply", "HTTP"], "EventChannel gives a Dart stream. MethodChannel is for a call with one answer."],
    ["What does Pigeon give you over a hand-written MethodChannel?", ["Generated, type-safe code on both sides", "Better battery life", "Access to private APIs", "No native code at all"], "Method names and argument types are checked by the compiler, and not only at run time."],
    ["On which thread must native code call a Flutter channel by default?", ["The platform's main thread", "Any background thread", "The raster thread", "A new isolate"], "Do heavy work in the background, then switch to the main thread to send the answer. Background handlers need a task queue."],
  ],
  "Software Engineering Principles": [
    ["Which change shows the Open/Closed principle?", ["Adding a payment method by adding a class, without editing the checkout", "Making every field public", "Putting everything into one class", "Closing the repository"], "New behaviour comes with new code, and the working code stays untouched."],
    ["When is duplication better than an abstraction?", ["When two pieces look the same now but change for different reasons", "Never", "When the code is long", "When you write tests"], "A wrong shared abstraction ties unrelated things together, and is harder to undo than a copy."],
    ["What does the Dependency Inversion principle say?", ["High-level code depends on an abstraction, and so do the details", "Every class needs an interface", "The UI must own the database", "Dependencies should be updated weekly"], "The abstraction belongs to the side that uses it."],
  ],
  "Code Quality & Best Practices": [
    ["What is the problem here?", ["The context may no longer be valid after the await", "Navigator can't be used in a callback", "await isn't allowed here", "Nothing"], "The widget can be removed while save is running. Check `if (!context.mounted) return;` after the await.", "onPressed: () async {\n  await save();\n  Navigator.of(context).pop();\n}"],
    ["What is wrong with `catch (e) {}`?", ["The error disappears, and the app goes on in an unknown state", "It is a syntax error", "It is slow", "It catches only Exceptions"], "Handle the errors you expect, and let the rest reach your crash reporting."],
    ["What must you do with an AnimationController in `dispose`?", ["Call its dispose before super.dispose", "Set it to null", "Nothing", "Call reset"], "Otherwise its ticker stays active, and Flutter reports a leak in debug mode."],
  ],
};
export const FLUTTER_TESTS: TestItem[] = Object.entries(BANK).flatMap(([topic, rows]) => rows.map(([q, options, why, code]) => ({ topic, q, options, why, code })));
