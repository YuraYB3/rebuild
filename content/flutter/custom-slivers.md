---
title: Slivers and the lazy scroll
category: Advanced UI & Animations
difficulty: advanced
minutes: 35
order: 15
summary: What a sliver is asked for and what it answers, so that collapsing headers and mixed lists stop being magic.
related: [flutter-layout-constraints, flutter-jank, animations-explicit]
quiz:
  - q: "What does a sliver report that a box doesn't?"
    options: ["Its colour", "Geometry such as scroll extent and paint extent", "Its parent", "Its frame rate"]
    answer: 1
    why: "A box reports one size. A sliver says how much scrolling it represents and how much of it is painted now. The two can differ."
  - q: "You need a banner, a grid and a long list in one scroll view. What is the right structure?"
    options: ["A Column in a SingleChildScrollView with shrinkWrap lists", "One CustomScrollView with a sliver for each part", "Three nested ListViews", "A Stack"]
    answer: 1
    why: "One viewport and one scroll position. Each part stays lazy, so only visible items are built."
  - q: "Why does `SliverFixedExtentList` scroll faster to a distant position than `SliverList`?"
    options: ["It caches images", "It calculates which item is at an offset instead of laying out the items before it", "It uses an isolate", "It skips painting"]
    answer: 1
    why: "With a known extent, the index is a division. Without it, the list has to discover the heights along the way."
---
A box asks: “how big may I be?” A sliver asks: “given how far we have scrolled, how much of me do you need?” That is the entire difference, and it makes lazy scrolling possible.

## A different conversation

A viewport passes each child `SliverConstraints`. The important ones are `scrollOffset` (how much of this sliver has gone past the leading edge) and `remainingPaintExtent` (how much room is left on the screen). The child answers with `SliverGeometry`:

- `scrollExtent`: how much scrolling I represent in total.
- `paintExtent`: how much I'm painting now.
- `layoutExtent`: how far the next sliver should be pushed down.

A pinned header is nothing more than a sliver that keeps a positive `paintExtent` after its content has scrolled away.

## Composition first

You can build most screens from the slivers that exist:

```dart
CustomScrollView(
  slivers: [
    const SliverAppBar(pinned: true, expandedHeight: 200, flexibleSpace: Cover()),
    SliverPadding(
      padding: const EdgeInsets.all(16),
      sliver: SliverGrid.builder(
        gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
          maxCrossAxisExtent: 180, mainAxisSpacing: 12, crossAxisSpacing: 12),
        itemCount: featured.length,
        itemBuilder: (context, i) => FeaturedCard(featured[i]),
      ),
    ),
    SliverMainAxisGroup(
      slivers: [
        const PinnedHeaderSliver(child: SectionTitle('All')),
        SliverList.separated(
          itemCount: items.length,
          itemBuilder: (context, i) => ItemTile(items[i]),
          separatorBuilder: (_, _) => const Divider(height: 1),
        ),
      ],
    ),
  ],
)
```

`SliverMainAxisGroup` keeps a header pinned only while its own section is visible. That gives you the section headers of a contacts app without a package.

## Writing your own

A box that fades as it scrolls away:

```dart
class RenderFadingSliver extends RenderSliverSingleBoxAdapter {
  @override
  void performLayout() {
    child!.layout(constraints.asBoxConstraints(), parentUsesSize: true);
    final extent = child!.size.height;
    final painted = calculatePaintOffset(constraints, from: 0, to: extent);
    geometry = SliverGeometry(
      scrollExtent: extent,
      paintExtent: painted,
      maxPaintExtent: extent,
      hasVisualOverflow: extent > constraints.remainingPaintExtent || constraints.scrollOffset > 0,
    );
    setChildParentData(child!, constraints, geometry!);
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final visible = (1 - constraints.scrollOffset / child!.size.height).clamp(0.0, 1.0);
    context.pushOpacity(offset, (visible * 255).round(), super.paint);
  }
}
```

Layout says how much is there. Paint decides how it looks. The scroll position reaches you through the constraints, so you don't need a controller or a listener.

## In real projects

- `SliverList` with a very long list and jumps to far positions: give it `itemExtent` or `prototypeItem` if the heights are equal.
- `SliverFillRemaining(hasScrollBody: false)` keeps a button at the bottom on tall screens and lets it scroll on short ones.
- `NestedScrollView` is for tabs under a collapsing header. If you have no inner scrollables, you don't need it.

## Common mistakes

- **`shrinkWrap` inside a `Column` inside a scroll view.** Every item is built at once.
- **Putting a whole list in one `SliverToBoxAdapter`.** It is valid, and no longer lazy.
- **Listening to a `ScrollController` with `setState`** to animate a header. You rebuild on each frame for information that the sliver already receives.

## Try it

Rebuild a screen you know, such as a product page or a profile, as a single `CustomScrollView`. Count how many `ScrollController`s and `LayoutBuilder`s disappear.
