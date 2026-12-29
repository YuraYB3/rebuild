---
title: Finding jank with evidence
category: Performance Optimization
difficulty: intermediate
minutes: 30
order: 11
summary: A repeatable way to find a slow frame, name its cause and prove that the fix worked.
related: [flutter-rendering-pipeline, dart-isolates, flutter-memory-leaks]
quiz:
  - q: "The raster bar is long and the UI bar is short. Where do you look first?"
    options: ["Expensive build methods", "Blurs, clips, large images and overlapping transparency", "JSON parsing", "Bloc transitions"]
    answer: 1
    why: "The Dart side finished in time. The scene it described is expensive for the GPU."
  - q: "A 4000 × 3000 photo is shown as a 60 px avatar. How much memory does the decoded image take without `cacheWidth`?"
    options: ["About 11 KB", "About 1 MB", "About 48 MB", "The size of the JPEG file"]
    answer: 2
    why: "Decoded images use 4 bytes per pixel: 4000 × 3000 × 4 = 48 million bytes. The file size doesn't matter once it is decoded."
  - q: "Why is a simulator or a debug build a poor place to measure?"
    options: ["They have no DevTools", "Neither runs the optimised code on the hardware your users have", "They always run at 120 Hz", "They skip the raster thread"]
    answer: 1
    why: "Debug mode uses JIT compilation and adds checks, and a simulator uses your computer's processor. Use profile mode on a slow, real phone."
---
“It feels slow” is a report, not a diagnosis. This lesson is a method: reproduce, measure, name the cause, fix one thing, and measure again.

## 1. Reproduce it honestly

Use a real device, ideally the slowest one you support, in profile mode:

```bash
flutter run --profile
```

Write down the exact action, for example “fling the feed from the top for three seconds”. You will repeat it after the fix.

## 2. Read the frame chart

DevTools shows two bars for each frame. They answer the first question for you.

**The UI bar is long.** Dart was busy. Typical causes:

- A `setState` or a `BlocBuilder` high in the tree that rebuilds a whole screen.
- Work inside `build`: sorting, date formatting, regular expressions.
- Synchronous parsing or a large loop in the same turn.
- Lists built all at once, with `ListView(children: [...])` or `shrinkWrap`.

**The raster bar is long.** The scene is expensive. Typical causes:

- Images decoded much larger than they appear.
- `BackdropFilter`, large blurs, and shadows on many items.
- `Opacity` or `ShaderMask` over large areas, which need off-screen layers.

## 3. Name the cause before you touch the code

Turn on *Track widget builds* and look at what was rebuilt in the slow frame. Then finish this sentence: “This frame was slow because ___ took ___ ms.” If you can't, you aren't ready to fix it.

## Three fixes that come up again and again

**Subscribe lower and to less.**

```dart
// Rebuilds the page on every change in the cart.
final cart = context.watch<CartBloc>().state;

// Rebuilds one Text, and only when the count changes.
BlocSelector<CartBloc, CartState, int>(
  selector: (state) => state.items.length,
  builder: (context, count) => Text('$count'),
);
```

**Decode images at the size you need.**

```dart
Image.network(
  url,
  width: 60,
  cacheWidth: (60 * MediaQuery.devicePixelRatioOf(context)).round(),
);
```

**Do the work once.** Move sorting and formatting out of `build` and into the bloc or a view model, so that it happens when the data changes, not when the frame does.

## 4. Prove it

Repeat the same action. Compare the slowest frames, not the average, because people notice the worst moment. For screens that matter, put the measurement in an integration test with `traceAction`, and keep the summary.

## Common mistakes

- **Adding `const` everywhere and hoping.** It's a good habit, and it rarely fixes a real problem.
- **Changing five things at once.** You won't know which one helped, or which one hurt.
- **Fixing frames nobody sees.** A 20 ms frame during a page load is invisible. The same frame during a scroll isn't.

## Try it

Make a list with 500 network photos and no `cacheWidth`. Look at the memory view while you scroll. Add the parameter, repeat, and write down both numbers.
