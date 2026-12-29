---
title: Constraints go down, sizes go up
category: Flutter Internals
difficulty: intermediate
minutes: 25
order: 5
summary: One sentence that explains almost every layout error, and how to use it instead of guessing.
related: [flutter-three-trees, custom-slivers]
quiz:
  - q: "A `Container(width: 100, height: 100)` is the root of the screen and fills all of it. Why?"
    options: ["Container ignores its width", "The screen gives tight constraints, so there is only one allowed size", "MaterialApp overrides it", "It needs a `const`"]
    answer: 1
    why: "Under tight constraints the minimum equals the maximum. Wrap it in `Center` or `Align`, which pass loose constraints on."
  - q: "Why does a `ListView` inside a `Column` throw “unbounded height”?"
    options: ["ListView needs a controller", "Column gives its non-flexible children infinite height, and the list wants to be as tall as allowed", "Column can't scroll", "The items have no keys"]
    answer: 1
    why: "The list tries to fill infinity. `Expanded` gives it what is left; `shrinkWrap` works too, but lays out every item."
  - q: "What is the main cost of `IntrinsicHeight`?"
    options: ["It disables repaint boundaries", "It asks children for their size before the real layout, which can multiply the work when nested", "It needs an extra isolate", "It prevents hot reload"]
    answer: 1
    why: "Flutter's layout is a single pass. Intrinsic sizes add a speculative pass, and nested ones can become quadratic in depth."
---
Flutter lays out a whole screen in one walk through the tree. That's only possible because the rules are strict:

> **Constraints go down. Sizes go up. The parent sets the position.**

## What the words mean

A **constraint** is four numbers: minimum and maximum width, minimum and maximum height. A parent passes them to a child. The child chooses a size within them and reports it. The parent then decides where the child goes.

So a widget:

- can't have any size it likes, only one that the constraints allow;
- doesn't know where it is on the screen;
- can't be fully understood without its parent.

Constraints are **tight** when minimum and maximum are equal, **loose** when the minimum is zero, and **unbounded** when the maximum is infinite.

## Reading the classic errors

**“Vertical viewport was given unbounded height.”** A `Column` lets its ordinary children be as tall as they want, so it passes an infinite maximum. A `ListView` tries to be as tall as possible. Infinity isn't a size.

```dart
Column(
  children: [
    const SearchField(),
    Expanded(child: ListView.builder(itemBuilder: buildItem)), // gets what is left
  ],
)
```

**“RenderFlex overflowed by 42 pixels.”** A `Row` first lays out the children that aren't flexible, with unbounded width. A long `Text` then takes one very long line. Put it in `Expanded` or `Flexible`, and it receives a real maximum and can wrap.

**“My SizedBox is ignored.”** Its parent passed tight constraints. `SizedBox` can only choose within what it's given. `Align`, `Center` and `UnconstrainedBox` loosen them.

## A method that replaces guessing

When a layout surprises you, ask three questions from top to bottom:

1. What constraints does this widget receive? `LayoutBuilder` prints them, and the inspector shows them.
2. What does this kind of widget do with them? It fills (`ListView`, `Center`), wraps its child (`Padding`, `Opacity`), or takes a fixed size (`SizedBox`, `Image`).
3. Where does the parent put it?

## In real projects

- `LayoutBuilder` is the right tool for components that adapt. It responds to the space available, while `MediaQuery` tells you about the whole window. A card in a side panel cares about the first.
- `ConstrainedBox(constraints: BoxConstraints(maxWidth: 640))` keeps text readable on a tablet.
- `CustomMultiChildLayout` or a small render object is cleaner than three nested `LayoutBuilder` widgets.

## Common mistakes

- **`shrinkWrap: true` as a reflex.** It makes the list lay out *all* its items to learn its height, so a list of a thousand items is no longer lazy. Use slivers in one `CustomScrollView`.
- **`IntrinsicHeight` in list items.** It works, and then the list gets long.
- **`Expanded` outside a `Row`, `Column` or `Flex`.** It is an instruction to a flex parent, and nobody else can read it.

## Try it

Before you run it, predict the size of the red box: `Center(child: ConstrainedBox(constraints: BoxConstraints(minWidth: 70, maxWidth: 150), child: Container(color: Colors.red, width: 10)))`. Then change the width to 1000.
