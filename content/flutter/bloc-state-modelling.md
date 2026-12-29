---
title: Modelling state so that nonsense can't be expressed
category: BLoC & State Management
difficulty: intermediate
minutes: 25
order: 10
summary: One class with flags, or a sealed hierarchy? When each is right, and how to refresh data without a flash of spinner.
related: [bloc-concurrency, dart-sealed-patterns, error-handling-results]
quiz:
  - q: "A state class has `isLoading`, `error` and `data`, all independent. How many combinations of present and absent are there, and how many normally make sense?"
    options: ["3 and 3", "6 and 6", "8, of which about 3 or 4 make sense", "8, and all of them make sense"]
    answer: 2
    why: "Three independent yes/no values give eight combinations. Each meaningless one is a bug that you have to prevent by hand."
  - q: "When is one class with `copyWith` the better choice?"
    options: ["Never", "For a form whose fields change independently and exist together", "For login status", "When using Cubit"]
    answer: 1
    why: "Form fields really do coexist. A sealed hierarchy would make you copy every field from one state to another."
  - q: "Your state has a `List` that you change with `add`, and you emit the same object again. Why doesn't the interface update?"
    options: ["Lists can't be stored in a state", "The new state equals the old one, so bloc skips it", "BlocBuilder needs a key", "`add` is asynchronous"]
    answer: 1
    why: "Bloc ignores a state equal to the current one. Create a new list, so that there is a difference to see."
---
Most state bugs aren't logic errors. They are states that should never have been possible: a spinner over an error, or an empty list that means “not loaded yet”.

## Count the possibilities

```dart
class OrdersState {
  final bool isLoading;
  final String? error;
  final List<Order>? orders;
}
```

Three independent fields give eight combinations. What does the screen show when `isLoading` is true *and* `error` is set? Every reader has to guess, and every widget may guess differently.

A sealed hierarchy allows only the real ones:

```dart
sealed class OrdersState {}
final class OrdersLoading extends OrdersState {}
final class OrdersFailed extends OrdersState {
  OrdersFailed(this.failure);
  final Failure failure;
}
final class OrdersReady extends OrdersState {
  OrdersReady(this.orders, {this.refresh = const Idle()});
  final List<Order> orders;
  final RefreshStatus refresh;
}
```

## The refresh problem

The simple version of this pattern has a well-known flaw. The user pulls to refresh, the bloc emits `OrdersLoading`, and the list disappears behind a spinner. If the refresh then fails, perfectly good data is replaced by an error page.

Look at `OrdersReady` above. Refreshing is not a state of the *screen*. It is something that happens *while the data is there*. So it belongs inside that state. A failed refresh becomes a small message above a list that still works.

The question to ask is: **can these two facts be true at the same moment?** If yes, they are fields of one state. If no, they are different states.

## Where one class wins

A form is the opposite case. Email, password and “remember me” all exist at once and change separately.

```dart
class LoginState extends Equatable {
  const LoginState({this.email = '', this.password = '', this.submission = const NotSubmitted()});
  final String email;
  final String password;
  final Submission submission;   // sealed: NotSubmitted, Submitting, Rejected(reason)

  bool get canSubmit => email.contains('@') && password.length >= 8 && submission is! Submitting;

  @override
  List<Object?> get props => [email, password, submission];
}
```

The outer class is flat, and the part with exclusive options is sealed. Real states are often such a mixture. `canSubmit` is computed, not stored, so it can't get out of step.

## Events that aren't state

“Show a message” and “go to the next screen” happen once. If you keep them in the state, they may repeat after a rebuild. Use `BlocListener` with `listenWhen` to react to the *transition* from `Submitting` to `Accepted`.

## Common mistakes

- **Storing what can be computed**, such as `totalPrice` beside `items`.
- **Mutating a collection in place.** The old and the new state are then the same object, and nothing is emitted.
- **`copyWith` that can't set null.** `error: error ?? this.error` never clears the error. Sealed states avoid the problem.
- **One huge app state.** Every widget then has to filter out what it doesn't care about.

## Try it

Draw the states of a screen you know as circles and the events as arrows. Any arrow you can't name, and any circle you can't reach, is worth a closer look in the code.
