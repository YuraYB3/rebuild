---
title: From setState to pixels
category: Flutter Internals
difficulty: advanced
minutes: 35
order: 6
summary: What happens in the milliseconds of one frame, which thread does what, and what Impeller changed.
related: [flutter-three-trees, flutter-jank, custom-slivers]
quiz:
  - q: "Which phase can Flutter skip when only a colour changes?"
    options: ["Paint", "Layout", "Compositing", "Rasterising"]
    answer: 1
    why: "A colour doesn't affect geometry, so the render object calls `markNeedsPaint`, not `markNeedsLayout`."
  - q: "What did precompiled shaders in Impeller mainly remove?"
    options: ["Slow network images", "Jank the first time an animation ran, caused by compiling shaders on the device", "Garbage collection", "The build phase"]
    answer: 1
    why: "Skia built many shaders at runtime, when an effect first appeared. Impeller ships a known, small set compiled in advance."
  - q: "What does a `RepaintBoundary` do?"
    options: ["Prevents rebuilds", "Gives its subtree its own layer, so that it and its surroundings can be repainted separately", "Moves painting to an isolate", "Caches widgets"]
    answer: 1
    why: "It isolates painting only. It costs memory, so it helps where a small busy area sits beside a large quiet one."
---
At 60 Hz a frame has 16.7 ms. At 120 Hz it has 8.3 ms. Knowing what happens inside that time turns performance work from guessing into reading.

## The phases, in order

1. **Animate.** Tickers fire and animation values change.
2. **Build.** Dirty elements rebuild, and new widgets are compared with old ones.
3. **Layout.** Constraints go down and sizes go up, only where something was marked as needing layout.
4. **Paint.** Render objects record drawing commands into layers. No pixels yet.
5. **Composite.** The layers are assembled into a scene and handed over.
6. **Raster.** The engine turns the scene into GPU work.

Steps 1 to 5 are Dart code on the main isolate. Step 6 happens on the **raster thread**. DevTools shows both as separate bars, and that is the first thing to look at. A long UI bar means your Dart code is slow. A long raster bar means that the scene is expensive to draw.

On current Flutter versions, Dart's main isolate runs on the **platform thread** of the operating system on mobile and desktop. Earlier there was a separate UI thread. This allows direct synchronous calls to native code, and it also means that slow native code on that thread delays your frames.

## Marking less as dirty

Every render object decides how much of the pipeline has to run again:

```dart
class RenderBadge extends RenderBox {
  RenderBadge(this._color, this._diameter);

  Color _color;
  set color(Color value) {
    if (value == _color) return;
    _color = value;
    markNeedsPaint();      // same size, new look
  }

  double _diameter;
  set diameter(double value) {
    if (value == _diameter) return;
    _diameter = value;
    markNeedsLayout();     // layout, and then paint as well
  }

  @override
  void performLayout() => size = constraints.constrain(Size.square(_diameter));

  @override
  void paint(PaintingContext context, Offset offset) => context.canvas.drawCircle(
        offset + size.center(Offset.zero), _diameter / 2, Paint()..color = _color);
}
```

This is why `Transform` is cheap to animate and `width` is not. A transform changes only how something is painted. A width sends layout through the parents and children.

## What Impeller changed

Skia, the earlier engine, generated and compiled shaders when it first met an effect. The first run of an animation could therefore stutter, and the second was smooth. **Impeller** compiles a fixed set of shaders when the engine is built, so this kind of jank is gone.

Impeller is the only engine on iOS. On Android it's the default from API 29, with an OpenGL fallback for older devices, and it's now the default on desktop too. Flutter on the web still uses Skia.

What it didn't change: blurs, large `saveLayer` areas and many overlapping transparent layers still cost GPU time.

## In real projects

- A small spinner over a complex map: put a `RepaintBoundary` around the spinner, or the map is painted again with every tick.
- Prefer a colour with alpha to an `Opacity` widget. `Opacity` often needs an extra off-screen layer.
- `Clip.antiAliasWithSaveLayer` is almost never needed.

## Common mistakes

- **Measuring in debug mode.** Debug builds run unoptimised code with extra checks. Use `flutter run --profile` on a real, slow phone.
- **Adding `RepaintBoundary` everywhere.** Each one takes memory. Turn on “Highlight repaints” in DevTools and add them where you see waste.

## Try it

Record a scroll in profile mode. Find one frame that is too long, say which bar is long, and only then open the code.
