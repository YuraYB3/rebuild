---
title: When the passive is the better choice
category: Passive voice
difficulty: intermediate
minutes: 15
order: 4
summary: The passive isn't bad style. It is a tool for choosing what the sentence is about.
related: [discussing-bugs, articles, code-review-english]
quiz:
  - q: "Which sentence is best in an incident report where nobody should be blamed?"
    options: ["Oleh deleted the wrong table.", "The wrong table was deleted.", "It deleted the wrong table.", "The wrong table deleted."]
    answer: 1
    why: "The event matters, not the person. The passive leaves the person out in a natural way."
  - q: "Which verb can't be used in the passive?"
    options: ["fix", "release", "happen", "test"]
    answer: 2
    why: "“Happen” has no object, so nothing can become the subject. Say “It happened”, never “It was happened”."
  - q: "“The app ___ right now.”"
    options: ["is updated", "is being updated", "has updated", "was updating"]
    answer: 1
    why: "Something is in progress at this moment, and the app receives the action: “is being + participle”."
---
“Avoid the passive” is popular advice that's only half true. The passive answers a question of **focus**: what is this sentence about?

## The form

The object moves to the front, *be* carries the tense, and the main verb becomes a participle.

| Time | Active | Passive |
| --- | --- | --- |
| Present | They **test** each build. | Each build **is tested**. |
| In progress | They **are testing** it. | It **is being tested**. |
| Past | They **tested** it. | It **was tested**. |
| Perfect | They **have tested** it. | It **has been tested**. |
| Modal | They **must test** it. | It **must be tested**. |

## Four good reasons

**1. The doer is unknown or unimportant.** *My bike **was stolen**. The app **was downloaded** 5,000 times.*

**2. The thing is the topic.** If the paragraph is about the token, let the token be the subject: *The token **is stored** in the keychain. It **is refreshed** every hour.*

**3. You describe a process.** *The image **is resized**, then it **is sent** to the server.*

**4. You want to be tactful.** *The invoice **hasn't been paid** yet* is milder than *You haven't paid*.

## When the active is better

If somebody must act, name them. *The tests should be updated* leaves everyone waiting for someone else. *Could you update the tests?* gets it done.

It's also better when the passive makes a sentence heavy:

> A decision was made by the team to postpone the release.
>
> → **The team decided to postpone the release.**

## “Get” and “have something done”

- In conversation, *get* is common for changes: *The build **got cancelled**. I **got stuck**.*
- When someone does something for you: *I **had** my phone **repaired**. We're **having** the app **tested** by an agency.* The order matters: *I repaired my phone* means that you did it yourself.

## Watch out for

- Verbs with no object have no passive: *happen, appear, arrive, disappear, seem, consist*. ~~The error was appeared.~~
- ~~It is build by Gradle.~~ → *It is **built** by Gradle.* Check irregular participles.
- Use *by* only when the doer matters: *It was written **by** a student.*

## Practice

Describe how your favourite dish is made, from start to finish, using the passive. Then describe the same thing as instructions to a friend in the active. Notice how the feeling changes.
