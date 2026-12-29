import type { MediaKind } from "@/lib/db/types";

export interface MediaSeed { id: string; kind: MediaKind; title: string; creator: string; category: string; notes: string; lessonIds: string[] }

/** Suggestions to start the library with. All of them begin as "Want to explore". */
export const MEDIA_SEED: MediaSeed[] = [
  { id: "designing-data", kind: "book", title: "Designing Data-Intensive Applications", creator: "Martin Kleppmann", category: "Software", notes: "The clearest map of storage, replication and consistency. Good for one chapter a week.", lessonIds: ["cap-of-offline-first"] },
  { id: "philosophy-design", kind: "book", title: "A Philosophy of Software Design", creator: "John Ousterhout", category: "Software", notes: "Short and full of opinions. Its idea of “deep modules” is a good challenge to habits from clean architecture.", lessonIds: ["deep-modules"] },
  { id: "thinking-fast", kind: "book", title: "Thinking, Fast and Slow", creator: "Daniel Kahneman", category: "Psychology", notes: "A classic. Read the chapter on priming with care: Kahneman himself later said he had put too much faith in those studies.", lessonIds: ["cognitive-biases"] },
  { id: "behave", kind: "book", title: "Behave", creator: "Robert Sapolsky", category: "Neuroscience", notes: "Why we do what we do, from a second before the act to millions of years before it.", lessonIds: ["neurons-and-plasticity"] },
  { id: "sapolsky-lectures", kind: "video", title: "Human Behavioral Biology", creator: "Robert Sapolsky, Stanford", category: "Neuroscience", notes: "A complete lecture course, free on YouTube.", lessonIds: ["stress-and-recovery"] },
  { id: "entangled", kind: "book", title: "Entangled Life", creator: "Merlin Sheldrake", category: "Biology", notes: "Fungi, and how strange life can be.", lessonIds: [] },
  { id: "seven-lessons", kind: "book", title: "Seven Brief Lessons on Physics", creator: "Carlo Rovelli", category: "Physics", notes: "Under a hundred pages. Made for low-energy days.", lessonIds: ["what-time-is"] },
  { id: "meditations", kind: "book", title: "Meditations", creator: "Marcus Aurelius", category: "Philosophy", notes: "Private notes that were never meant for readers. Open it anywhere.", lessonIds: ["stoicism"] },
  { id: "in-our-time", kind: "podcast", title: "In Our Time", creator: "BBC Radio 4", category: "General knowledge", notes: "Academics discuss one idea per episode. Excellent for English listening too.", lessonIds: [] },
  { id: "99pi", kind: "podcast", title: "99% Invisible", creator: "Roman Mars", category: "Design", notes: "The design of things nobody notices. Clear American English.", lessonIds: [] },
  { id: "cosmos", kind: "documentary", title: "Cosmos: A Personal Voyage", creator: "Carl Sagan", category: "Astronomy", notes: "From 1980 and still moving.", lessonIds: ["how-we-know-the-universe-expands"] },
  { id: "octopus-teacher", kind: "documentary", title: "My Octopus Teacher", creator: "Pippa Ehrlich, James Reed", category: "Biology", notes: "A man recovers by paying attention to one animal every day.", lessonIds: [] },
  { id: "arrival", kind: "film", title: "Arrival", creator: "Denis Villeneuve", category: "Science fiction", notes: "Language, time and choice.", lessonIds: ["language-and-thought"] },
  { id: "ikiru", kind: "film", title: "Ikiru", creator: "Akira Kurosawa", category: "Drama", notes: "What does it mean to use the time you have?", lessonIds: ["how-film-editing-makes-meaning"] },
  { id: "worst-mistake", kind: "article", title: "The Magical Number Seven, Plus or Minus Two", creator: "George A. Miller", category: "Psychology", notes: "The 1956 paper behind the famous number. It is funnier than you would expect.", lessonIds: ["working-memory"] },
];
