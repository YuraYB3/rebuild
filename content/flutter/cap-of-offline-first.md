---
title: Offline-first, and what you give up for it
category: Architecture & Design Patterns
difficulty: advanced
minutes: 40
order: 8
summary: Local database as the source of truth, an outbox for changes, and an honest answer to the question of who wins a conflict.
related: [deep-modules, error-handling-results, bloc-concurrency]
quiz:
  - q: "In an offline-first app, what does the interface read from?"
    options: ["The network, with the cache as a fallback", "The local database, always", "Memory in the bloc", "Whichever answers first"]
    answer: 1
    why: "One source of truth removes a whole class of bugs. The network only updates the database, and the interface watches the database."
  - q: "Why should every queued change carry an id made on the device?"
    options: ["For sorting", "So the server can recognise a retry and not apply it twice", "To encrypt it", "Because servers can't create ids"]
    answer: 1
    why: "If the response is lost, the client can't know whether the request arrived. With an idempotency key it can safely send it again."
  - q: "What is the main weakness of last-write-wins?"
    options: ["It needs a server", "One of two concurrent edits is lost without notice", "It is slow", "It can't handle deletions"]
    answer: 1
    why: "It is simple and predictable, and it discards data. That is fine for a setting, and bad for a shared document."
---
“Works offline” can mean two very different things. A cache shows old data when the network fails. An **offline-first** app treats the network as an optimisation. This app is built the second way, so you can read its source as an example.

## The shape

```
UI  ←watch—  local database  ←—  pull changes  ←  server
 └— write →  local database + outbox  —→  push  →  server
```

The interface never waits for the network. It writes to the database, the database notifies the interface, and a separate process does the syncing.

```dart
class NoteRepository {
  NoteRepository(this._db, this._sync);
  final AppDatabase _db;
  final SyncScheduler _sync;

  Stream<List<Note>> watchAll() => _db.notes.watch();

  Future<void> save(Note note) async {
    await _db.transaction(() async {
      await _db.notes.put(note.copyWith(updatedAt: DateTime.now().toUtc()));
      await _db.outbox.add(Change.upsert(id: const Uuid().v4(), entity: note.id));
    });
    _sync.schedule();
  }
}
```

The transaction matters. If the note is saved and the outbox entry isn't, that change will never reach the server and nobody will notice.

## Four decisions you can't avoid

**1. Identity.** Rows created offline need ids before the server sees them, so create UUIDs on the device.

**2. Deletion.** If you simply delete a row, another device that still has it will send it back. Keep a marker (a *tombstone*) with the time of deletion.

**3. Retries.** A request can succeed while its response gets lost. Make every operation safe to repeat: use upserts, or an idempotency key the server remembers.

**4. Conflicts.** Two devices edit the same thing while apart. Your options, from simple to complex:

| Strategy | Good for | The price |
| --- | --- | --- |
| Last write wins | Settings, one user on several devices | One edit is lost |
| Merge per field | Forms, profiles | More bookkeeping |
| Ask the user | Rare, valuable edits | Interrupts people |
| CRDT | Shared text | Complexity and size |

## What theory says

The CAP theorem states that when the network is divided, a distributed system must choose between **consistency** and **availability**. A phone in a lift is a divided network. Offline-first chooses availability, so two devices *will* disagree for a while. The interface should be honest about it, and “3 changes waiting” is better than a false tick.

## Common mistakes

- **Trusting the phone's clock completely.** Clocks can be wrong. Let the server stamp the order of arrival for syncing, and use device time only to compare edits.
- **Retrying forever at full speed.** Use exponential backoff with some randomness, and stop on errors that will never succeed, such as a 400.
- **Syncing everything on each start.** Remember a cursor, and ask “what changed since?”
- **Treating a signed-out session as offline.** They need different messages and different actions.

## Try it

Take a to-do list and write down what happens when: you edit on two phones without a connection; you delete on one and edit on the other; the app is killed halfway through a push. If you can answer all three, you have a design.
