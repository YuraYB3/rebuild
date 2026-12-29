---
title: Widgets, elements and render objects
category: Flutter Internals
difficulty: intermediate
minutes: 30
order: 4
summary: The three trees behind every screen, and why state sometimes ends up on the wrong item in a list.
related: [flutter-layout-constraints, flutter-rendering-pipeline, flutter-jank]
quiz:
  - q: "What does Flutter compare to decide whether an existing element can be updated with a new widget?"
    options: ["All constructor arguments", "`runtimeType` and `key`", "The `==` operator only", "The widget's hash code"]
    answer: 1
    why: "`Widget.canUpdate` checks exactly those two. If they match, the element and its state stay, and only the configuration changes."
  - q: "You remove the first item of a list of stateful tiles without keys, and the second tile now shows the first one's checkbox state. Why?"
    options: ["setState wasn't called", "Elements are matched by position, so the first element, with its state, now gets the second widget", "The checkbox caches its value globally", "Hot reload is stale"]
    answer: 1
    why: "Without keys, position is the only identity. A `ValueKey(item.id)` ties the element to the data."
  - q: "What is `BuildContext`?"
    options: ["A copy of the theme", "The element itself, seen through a smaller interface", "The render object", "A map of inherited widgets"]
    answer: 1
    why: "Elements implement `BuildContext`. That's why a context can become unmounted: its element has left the tree."
---
“Everything is a widget” is a good first sentence and a poor explanation. A widget is only a description. Two other trees do the living and the drawing.

## Three jobs, three trees

| Tree | What it is | Lifetime |
| --- | --- | --- |
| Widget | An immutable description | One build |
| Element | The instance at a place in the tree. Holds the `State` | As long as that place keeps the same kind of widget |
| Render object | Size, position, painting, hit testing | As long as its element |

When you call `setState`, Flutter marks that **element** as dirty. On the next frame it asks for a new widget, then compares the old description with the new one. Creating widgets is cheap because they are small objects that never touch the screen. The expensive parts are kept and updated.

## The rule for keeping an element

```dart
static bool canUpdate(Widget oldWidget, Widget newWidget) =>
    oldWidget.runtimeType == newWidget.runtimeType &&
    oldWidget.key == newWidget.key;
```

If this returns true, the element stays and receives `didUpdateWidget`. If not, the whole subtree is thrown away, including every `State` in it, and built from scratch.

That one rule explains a lot:

- **Lost state.** You wrap a child in `Padding` only when some flag is set. The type at that position changes, so everything below is rebuilt and the text field loses its content. Keep the `Padding` and change its value instead.
- **State on the wrong item.** Children are matched by position unless they have keys. Delete the first tile, and its state moves to the next one.
- **Forcing a reset.** Give a widget a new key, such as `ValueKey(userId)`, and Flutter creates a fresh state. This is often clearer than resetting ten fields in `didUpdateWidget`.

## Why `const` helps

There is a second, faster check. If the new widget is *identical* to the old one, Flutter doesn't rebuild that subtree at all. A `const` widget is always the same instance. So is a `child` that you pass through a builder:

```dart
AnimatedBuilder(
  animation: controller,
  child: const ExpensivePanel(),            // built once
  builder: (context, child) => Transform.scale(
    scale: controller.value,
    child: child,                            // the same instance on every tick
  ),
);
```

## In real projects

- Extracting a **widget class** beats a helper method like `_buildHeader()`. A class gets its own element, so it can rebuild alone and can be `const`.
- `BlocSelector` and `context.select` work because an element subscribes. Put them low in the tree, so that a small element is marked dirty.
- `GlobalKey` can move an element, with its state, to another place in the tree. It is powerful, costly, and rarely what you need.

## Common mistakes

- `ValueKey(index)` in a list that can be reordered. The index *is* the position, so the key adds nothing.
- `UniqueKey()` inside `build`. It makes a new key on every build, which destroys the state every time.
- Storing a `BuildContext` and using it later. The element may be gone.

## Try it

Make a list of coloured stateful tiles where the colour is random and created in `initState`. Remove the first tile, with and without keys. Then open the widget inspector and find the elements.
