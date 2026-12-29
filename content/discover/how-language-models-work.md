---
title: What a language model does when it answers
category: Artificial Intelligence
difficulty: intermediate
minutes: 20
order: 13
summary: From predicting the next word to something that looks like thinking. What we know, what we don't, and how to use it wisely.
related: [neurons-and-plasticity, language-and-thought, how-to-weigh-evidence]
quiz:
  - q: "What is a language model trained to do first?"
    options: ["Look up facts in a database", "Predict the next piece of text", "Follow grammar rules written by people", "Pass exams"]
    answer: 1
    why: "Everything else grows out of that task, and is then shaped by further training with examples and feedback."
  - q: "Why can a model state something false with great confidence?"
    options: ["It's lying on purpose", "It produces plausible text, and plausible isn't the same as true", "Its database is out of date", "The temperature is too low"]
    answer: 1
    why: "The fluency comes from the same process whether a statement is right or wrong. That's why checking sources matters."
---
“The capital of France is…” You've already finished the sentence. A language model does the same thing, millions of times over, and it's still not fully understood why so much comes out of that.

## The basic task

A model gets a text with the end covered up and guesses the next piece, called a **token**: a word or part of a word. It compares its guess with the real text and adjusts its internal numbers, the *parameters*, by a tiny amount. After trillions of tokens, it predicts very well.

That sounds like autocomplete, and it is. But think about what it takes to predict well. To complete a crime novel at the sentence “The murderer is…”, it helps to have followed the plot. To complete “17 × 24 =”, it helps to be able to calculate. *How much* understanding this produces is one of the most disputed questions of our time.

## How words become numbers

Each token becomes a long list of numbers, a point in a space with thousands of dimensions. Words with similar meanings are close together. In early systems you could even calculate with them: *king − man + woman* landed near *queen*.

The breakthrough came in 2017 with the **transformer**. Its core is **attention**: for each word, the model works out which other words matter at the moment. In “The trophy didn't fit in the suitcase because *it* was too big”, *it* has to be linked to *trophy*. Change *big* to *small*, and the link moves to *suitcase*.

## From predicting to answering

After this first training, a model continues texts but isn't helpful. Asked a question, it might reply with three more questions, as on an exam sheet. Only a second stage, with examples and with feedback from people and automatic checks, makes it a conversation partner. Newer models are also trained to work through problems step by step before they answer.

## What it can't do reliably

- **Know what it doesn't know.** False statements sound just as smooth as true ones.
- **Look inside itself.** If you ask why it said something, you get a plausible story, not necessarily the real cause.
- **Be neutral.** It has learned from texts written by people, including their errors and prejudices.

## The Chinese room

In 1980 the philosopher John Searle imagined this: a man who knows no Chinese sits in a room. Notes with Chinese characters come in. He follows a thick rule book and passes perfect answers out. People outside are convinced that somebody in there understands Chinese. *Nobody does*, says Searle.

The most famous reply: maybe not the man, but the *whole system* does. After all, no single neuron in your head understands this sentence either.

(In fairness: the text you're reading was written with the help of such a model. Does that change how you judge it?)

## Using it wisely

- Use it where you can **check** the result: code that you test, a text that you know something about.
- Let it ask *you* questions instead of answering yours. You learn more that way.
- Be especially careful with quotations, numbers and sources.

## A question to take with you

How would you find out whether something understands, if you could only look at its answers? And how do you do that with people?

## Go further

- 3Blue1Brown's video series on neural networks
- Melanie Mitchell, *Artificial Intelligence: A Guide for Thinking Humans*
