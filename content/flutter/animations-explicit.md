---
title: Animations with intent
category: Advanced UI & Animations
difficulty: intermediate
minutes: 30
order: 14
summary: Choosing between implicit and explicit, staggering with one controller, and springs that respond to a finger.
related: [custom-slivers, flutter-rendering-pipeline, flutter-three-trees]
quiz:
  - q: "A card should move to a new position whenever its data changes. What is the simplest suitable tool?"
    options: ["An AnimationController with a Tween", "An implicitly animated widget such as AnimatedAlign", "A Ticker", "A Rive file"]
    answer: 1
    why: "The target changes and nothing needs to be controlled on the way. Implicit widgets animate from the current value to the new one, also when interrupted."
  - q: "How do you stagger three elements with one controller?"
    options: ["Three timers", "Give each its own `Interval` on the same controller", "Call `forward` three times", "Use three tickers"]
    answer: 1
    why: "An `Interval` maps part of the controller's 0 to 1 onto one element, so everything stays in step and reverses together."
  - q: "Why do springs suit gestures better than fixed durations?"
    options: ["They use less memory", "They can start with the velocity of the finger, so the movement continues without a jump", "They run on the GPU", "They always take 300 ms"]
    answer: 1
    why: "A curve starts with its own speed, whatever the finger was doing. A simulation accepts the speed as an input."
---
A good animation answers a question: where did this come from, what changed, did my tap work? If it answers none, leave it out.

## Pick the smallest tool

1. **The value changes and you only want it to be smooth.** Use an implicit widget: `AnimatedContainer`, `AnimatedOpacity`, or `TweenAnimationBuilder` for your own values.
2. **You need to control it**: repeat, reverse, pause, stagger, or follow a finger. Use an `AnimationController`.
3. **It has physics.** Drive the controller with a simulation.
4. **It is an illustration.** Use Rive or Lottie, and let a designer own it.

Most animations in an app belong to the first group.

## One controller, several parts

```dart
class _RevealState extends State<Reveal> with SingleTickerProviderStateMixin {
  late final _controller =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 420))..forward();

  Animation<double> _part(double begin, double end) => CurvedAnimation(
        parent: _controller,
        curve: Interval(begin, end, curve: Curves.easeOutCubic),
      );

  late final _title = _part(0.0, 0.6);
  late final _body = _part(0.2, 0.8);
  late final _action = _part(0.4, 1.0);

  @override
  Widget build(BuildContext context) => Column(children: [
        FadeTransition(opacity: _title, child: const Title()),
        FadeTransition(opacity: _body, child: const Body()),
        FadeTransition(opacity: _action, child: const Action()),
      ]);

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }
}
```

`FadeTransition` updates the render object directly, without rebuilding widgets on every tick. That's the advantage of the `…Transition` widgets over calling `setState` in a listener.

## Following a finger

Someone drags a sheet and lets go. If you now start a 300 ms curve, the sheet first stops and then begins at its own speed. Your hand notices. Continue with the finger's velocity instead:

```dart
void _onDragEnd(DragEndDetails details) {
  final velocity = -details.velocity.pixelsPerSecond.dy / _sheetHeight;
  final target = velocity > 1 || (velocity > -1 && _controller.value > 0.5) ? 1.0 : 0.0;
  const spring = SpringDescription(mass: 1, stiffness: 400, damping: 40);
  _controller.animateWith(SpringSimulation(spring, _controller.value, target, velocity));
}
```

A damping of 2·√(mass × stiffness), here 40, is *critical* damping: the fastest movement without a bounce. Go lower if you want a little life in it. For that, create the controller with `AnimationController.unbounded`, because the normal one cuts off values above 1.

## Timing that feels right

- Small feedback such as a button or switch: 100 to 150 ms.
- Panels and page changes: 200 to 350 ms.
- Things that enter should slow down at the end (`easeOut`). Things that leave can be faster than things that arrive.

## Respect the person

Some people get dizzy from movement and turn it off in the system settings. Check `MediaQuery.disableAnimationsOf(context)`, and switch to a short fade or no animation.

## Common mistakes

- **Animating layout** when a transform would do. Sizes go through layout on every frame.
- **Creating a controller or `CurvedAnimation` in `build`.** You get a new one on each rebuild and lose the old one.
- **Making people wait.** An animation that blocks the next tap feels slow, however smooth it is.

## Try it

Build a bottom sheet you can throw. First use a curve, then the spring. Give both to someone without explaining, and ask which one feels better.
