export interface SpeakingPrompt { kind: "Question" | "Voice diary" | "Explain it" | "Interview"; text: string; hints: string[] }

export const SPEAKING: SpeakingPrompt[] = [
  { kind: "Question", text: "What is something you changed your mind about in the last few years?", hints: ["I used to think that…", "What changed my mind was…", "Looking back, …"] },
  { kind: "Voice diary", text: "Describe today in detail, as if to a friend who is far away.", hints: ["The day started with…", "What stood out was…", "I ended up …ing"] },
  { kind: "Explain it", text: "Explain what BLoC is to a designer who has never written code.", hints: ["Think of it as…", "The point is that…", "In practice, this means…"] },
  { kind: "Interview", text: "Tell me about yourself. Stop after two minutes.", hints: ["I've been working with…", "Most recently, I…", "What I'm looking for now is…"] },
  { kind: "Question", text: "Which skill would you learn if it took no effort at all? What would you do with it first?", hints: ["If I could…, I would…", "The first thing I'd do is…"] },
  { kind: "Interview", text: "Describe a bug that was hard to find. How did you narrow it down?", hints: ["At first we assumed…", "To rule that out, I…", "It turned out that…"] },
  { kind: "Voice diary", text: "What felt a little easier this week than last week?", hints: ["I've noticed that…", "It's still hard to…, but…", "Compared with last week, …"] },
  { kind: "Explain it", text: "Explain the difference between a Future and a Stream with an example from daily life.", hints: ["A Future is like ordering…", "A Stream, on the other hand, …"] },
  { kind: "Question", text: "Should companies let people work from anywhere? Give both sides, then your own view.", hints: ["Some people argue that…", "That said, …", "On balance, I believe…"] },
  { kind: "Interview", text: "Tell me about a disagreement with a colleague and how it ended.", hints: ["We disagreed about…", "I tried to understand…", "In the end we agreed to…"] },
  { kind: "Voice diary", text: "Describe the place where you are now, using all the senses.", hints: ["To my left there is…", "I can hear…", "It smells of…"] },
  { kind: "Explain it", text: "Explain why an app can feel slow even when the network is fast.", hints: ["There are a few possible reasons.", "First of all, …", "Another common cause is…"] },
  { kind: "Question", text: "What would you tell yourself on the first day of your recovery?", hints: ["I would tell myself that…", "I wish I had known…", "It might help to…"] },
  { kind: "Interview", text: "You took a long break from work. How did you use that time?", hints: ["I took a career break because…", "During that time I…", "I kept my skills up by…"] },
  { kind: "Question", text: "Describe a film or a book without giving away the ending. Why should someone try it?", hints: ["It's set in…", "The story follows…", "What makes it special is…"] },
  { kind: "Explain it", text: "Explain clean architecture to a new team member in under two minutes.", hints: ["The main idea is…", "Dependencies point…", "The benefit is that…"] },
  { kind: "Voice diary", text: "Talk about something small that made you curious today.", hints: ["I came across…", "It made me wonder whether…", "I'd like to find out…"] },
  { kind: "Interview", text: "Why did you choose Flutter instead of native development for a project?", hints: ["There were three main reasons.", "The trade-off was…", "If I had to choose again, …"] },
  { kind: "Question", text: "If you could have dinner with one person from history, who would it be and what would you ask?", hints: ["I'd choose… because…", "I'd ask them whether…"] },
  { kind: "Explain it", text: "Give a one-minute status update about an imaginary project that is three days late.", hints: ["We're currently behind because…", "The impact is…", "Our plan is to…"] },
];

export interface Dialogue { id: string; title: string; situation: string; turns: { them: string; model: string; tip: string }[] }

export const DIALOGUES: Dialogue[] = [
  {
    id: "estimate", title: "A client wants it by Friday", situation: "The client asks for a new feature this week. You need until the middle of next week.",
    turns: [
      { them: "We'd really like to have the export feature live by Friday. That's doable, right?", model: "I understand why Friday matters to you. To be realistic, a version we can trust needs until Wednesday.", tip: "Show that you heard the reason before you disagree." },
      { them: "But it's just one button, isn't it?", model: "The button is quick. What takes time is handling large files and testing on older phones, so that nobody loses data.", tip: "“What takes time is…” explains the work without sounding defensive." },
      { them: "Is there anything we can show on Friday?", model: "Yes. By Friday I can give you a working demo with small files, and we can release the full version on Wednesday. Would that work for you?", tip: "Offer an option, then ask a question to close." },
    ],
  },
  {
    id: "review", title: "Disagreeing in a code review", situation: "A colleague added a singleton that you think will hurt testing.",
    turns: [
      { them: "I made the session manager a singleton. It's simpler this way.", model: "I see the appeal, and it does remove some wiring. My concern is testing: with a singleton, one test can affect the next.", tip: "“I see the appeal” + “My concern is…” separates the person from the problem." },
      { them: "We could just reset it between tests.", model: "We could. We'd have to remember that in every test, though. What if we register it in GetIt and pass it in? The call sites stay almost the same.", tip: "“What if we…?” makes a suggestion that is easy to accept." },
      { them: "Fair enough. Can we do that in a follow-up?", model: "That's fine with me, as long as we create the ticket now. I'll approve this one.", tip: "“As long as” sets a condition in a friendly way." },
    ],
  },
  {
    id: "outage", title: "Explaining an outage", situation: "The app could not log users in for forty minutes. A manager without a technical background asks you about it.",
    turns: [
      { them: "What happened this morning?", model: "Between 9:10 and 9:50, people couldn't log in. No data was lost, and it's working normally now.", tip: "Impact first, cause later. Use the past simple for finished events." },
      { them: "What caused it?", model: "A security certificate had expired, so phones refused to connect to our server. We renewed it at 9:45.", tip: "The past perfect (“had expired”) shows what happened earlier." },
      { them: "How do we know it won't happen again?", model: "We've set up automatic renewal, and we'll get an alert thirty days before any certificate expires.", tip: "Say what has already been done, not only what you will do." },
    ],
  },
  {
    id: "standup", title: "Asking for help at stand-up", situation: "You have been stuck on a platform channel problem for a day.",
    turns: [
      { them: "How's the camera integration going?", model: "It's going slower than I expected. Android works, but on iOS the preview freezes after a few seconds.", tip: "Be specific about what works and what doesn't." },
      { them: "What have you tried so far?", model: "I've ruled out permissions and I've checked the threading. I suspect the texture isn't being released.", tip: "The present perfect fits here: the actions matter now." },
      { them: "Do you need anything?", model: "Yes, please. Could someone who knows Swift spare half an hour this afternoon?", tip: "“Could someone spare…?” is polite and easy to say yes to." },
    ],
  },
  {
    id: "interview", title: "Questions about a gap in your CV", situation: "An interviewer asks about your time away from work.",
    turns: [
      { them: "I see that you haven't worked for a while. Could you tell me about that?", model: "Of course. I took time off to recover from a health problem. I'm glad to say I'm ready to work again.", tip: "Short, calm and complete. You don't owe any medical details." },
      { them: "How did you keep your skills up to date?", model: "I studied Flutter internals and testing in depth, and I built a personal learning app from start to finish.", tip: "Name concrete things that you can talk about for longer." },
      { them: "What would you need from us in the first month?", model: "A clear first task and regular feedback. I'd rather start with something small and ship it in the first two weeks.", tip: "“I'd rather + infinitive without to” expresses a preference." },
    ],
  },
  {
    id: "smalltalk", title: "Small talk before a call", situation: "You and one other person join a video call early.",
    turns: [
      { them: "Hi! Looks like we're the first ones here. How's your week going?", model: "Pretty well, thanks. A bit slower than usual, which has been nice. How about yours?", tip: "Give one detail, then return the question." },
      { them: "Busy! We're moving house on Saturday.", model: "Oh, that's a big one. Are you moving far?", tip: "React first, then ask one follow-up question." },
      { them: "Just across town. Ah, here are the others.", model: "Great. Good luck on Saturday! Shall we get started?", tip: "“Shall we…?” moves politely to business." },
    ],
  },
];

export interface Correction { wrong: string; right: string; why: string }
export const CORRECTIONS: Correction[] = [
  { wrong: "I work here since 2021.", right: "I've worked here since 2021.", why: "“Since” connects a past start to now, so English needs the present perfect." },
  { wrong: "Can you explain me this function?", right: "Can you explain this function to me?", why: "“Explain” takes the thing first, then “to” + person." },
  { wrong: "The informations in the ticket are outdated.", right: "The information in the ticket is outdated.", why: "“Information” is uncountable: no plural, singular verb." },
  { wrong: "If I will have time, I'll fix it today.", right: "If I have time, I'll fix it today.", why: "No “will” in the if-part when you talk about a real future possibility." },
  { wrong: "I'm agree with your comment.", right: "I agree with your comment.", why: "“Agree” is a verb, so it doesn't need “am”." },
  { wrong: "We discussed about the new design.", right: "We discussed the new design.", why: "“Discuss” takes a direct object. “Talk about” needs the preposition." },
  { wrong: "It depends from the platform.", right: "It depends on the platform.", why: "The fixed preposition is “on”." },
  { wrong: "He suggested me to use a stream.", right: "He suggested that I use a stream.", why: "“Suggest” is followed by “that + subject + verb” or by “-ing”, never by “me to”." },
  { wrong: "I look forward to hear from you.", right: "I look forward to hearing from you.", why: "Here “to” is a preposition, so a noun or an -ing form follows." },
  { wrong: "The bug was appeared after the update.", right: "The bug appeared after the update.", why: "“Appear” has no object, so it can't be passive." },
  { wrong: "Despite of the delay, we shipped on time.", right: "Despite the delay, we shipped on time.", why: "“Despite” stands alone; “in spite of” has “of”." },
  { wrong: "I have finished the task yesterday.", right: "I finished the task yesterday.", why: "A finished time such as “yesterday” needs the past simple." },
  { wrong: "This solution is more better.", right: "This solution is better.", why: "“Better” is already comparative. For emphasis say “much better”." },
  { wrong: "We need to do a decision today.", right: "We need to make a decision today.", why: "The collocation is “make a decision”." },
  { wrong: "Before to merge, please run the tests.", right: "Before merging, please run the tests.", why: "After a preposition of time, use the -ing form." },
  { wrong: "I didn't knew about this API.", right: "I didn't know about this API.", why: "“Did” already carries the past, so the main verb stays in its base form." },
  { wrong: "There is a lot of errors in the log.", right: "There are a lot of errors in the log.", why: "The verb agrees with “errors”, which is plural." },
  { wrong: "I'm used to work alone.", right: "I'm used to working alone.", why: "“Be used to” (accustomed) takes -ing. “I used to work alone” means a past habit." },
];

export interface Phrasing { stiff: string; context: string; natural: string[]; why: string }
export const PHRASINGS: Phrasing[] = [
  { stiff: "I don't understand your code.", context: "In a code review", natural: ["Could you walk me through this part?", "I'm having trouble following this section."], why: "Describing your own difficulty invites an explanation, not a defence." },
  { stiff: "It is impossible to do it in this sprint.", context: "To a product manager", natural: ["I don't think we can fit this into the sprint.", "To fit this in, we'd have to move something else out."], why: "The second version turns a refusal into a choice." },
  { stiff: "You made a mistake here.", context: "In a code review", natural: ["I think this might be off by one.", "Should this be `<` instead of `<=`?"], why: "Comment on the code, not on the person. A question leaves room to be wrong yourself." },
  { stiff: "I want to know when the design will be ready.", context: "In a chat message", natural: ["Do you know when the design will be ready?", "Any idea when the design might land?"], why: "An indirect question sounds softer. Note the word order: “when the design will be”." },
  { stiff: "Repeat, please.", context: "On a call", natural: ["Sorry, could you say that again?", "I didn't quite catch that."], why: "The bare imperative sounds like an order in English." },
  { stiff: "I have a question to you.", context: "In a meeting", natural: ["I have a question for you.", "Can I ask you something?"], why: "A question is “for” somebody." },
  { stiff: "How is it called?", context: "Anywhere", natural: ["What is it called?", "What do you call this?"], why: "English asks for the name with “what”." },
  { stiff: "We must to rewrite this module.", context: "In a planning meeting", natural: ["We really need to rewrite this module.", "This module is due for a rewrite."], why: "“Must” has no “to”, and it sounds stronger than most people intend." },
  { stiff: "I'm not agree at all.", context: "In a discussion", natural: ["I see it a bit differently.", "I'm not sure I agree with that."], why: "Understatement is the normal way to disagree at work." },
  { stiff: "Please find attached the document.", context: "In an email", natural: ["I've attached the document.", "Here's the document."], why: "The old formula is correct, but it sounds like a form letter." },
  { stiff: "Tell me your opinion about this.", context: "To a colleague", natural: ["What do you think?", "I'd love your take on this."], why: "Questions feel more collaborative than instructions." },
  { stiff: "I will do it until Monday.", context: "In a chat message", natural: ["I'll have it done by Monday.", "You'll have it by Monday."], why: "“By” is a deadline. “Until” means that the action continues up to that time." },
];

export interface WritingTask { title: string; task: string; checklist: string[]; model: string }
export const WRITING: WritingTask[] = [
  { title: "A bug report", task: "Report a bug: on Android, the keyboard covers the “Send” button after the phone is rotated. 60 to 90 words.", checklist: ["Steps are numbered and start with a verb", "Expected and actual results are separate", "The device and version are named"], model: "**The keyboard covers “Send” after rotation**\n\n1. Open any chat on Android 15 (Pixel 8, app 3.2.0).\n2. Tap the message field.\n3. Rotate the phone to landscape.\n\n**Expected:** the button stays above the keyboard.\n\n**Actual:** the keyboard covers it. You have to close the keyboard before you can send anything.\n\nIt happens every time. I couldn't reproduce it on iOS." },
  { title: "A pull request description", task: "Describe a change that moves image decoding to an isolate. Say why, what and how you tested it. Under 100 words.", checklist: ["The first sentence says why", "The change is described in two or three sentences", "Testing includes a measurement"], model: "Scrolling the gallery dropped frames because large images were decoded on the main isolate.\n\nThis change decodes them with `Isolate.run`. The widget API stays the same, and small images still decode in place, because starting an isolate would cost more than it saves.\n\nI scrolled a list of 200 photos on a Pixel 4a in profile mode. The slowest frames went from 48 ms to 11 ms." },
  { title: "Saying no politely", task: "A client asks for an extra feature with no change in budget. Decline, and offer an alternative. 80 to 120 words.", checklist: ["Thank them, or show you understand the need", "The “no” is clear, not hidden", "There is a concrete alternative", "The last line makes the next step easy"], model: "Hi Anna,\n\nThanks for the idea. I can see how offline maps would help your drivers.\n\nIt isn't something we can add within the current budget, because it would take about two weeks of work. There are two ways forward: we could plan it as a separate phase after the release, or replace the statistics screen, which is about the same size.\n\nPersonally, I'd release first and see how often drivers lose their connection.\n\nWould you like me to prepare an estimate for the separate phase?\n\nBest,\nAlex" },
  { title: "Explain a decision", task: "Explain to your team why you chose Cubit over Bloc for a small feature. 80 to 100 words. Use at least two linking words.", checklist: ["The decision is in the first sentence", "Both options are treated fairly", "Linking words connect the reasons"], model: "I'd like to use Cubit for the filter panel. The panel has three simple actions, and none of them needs debouncing or an event history. Bloc would therefore add event classes without giving us anything in return.\n\nBloc is still the better choice where the order of events matters, whereas here each action just replaces the state. If the panel grows, moving from Cubit to Bloc is a small change, because the states stay the same." },
  { title: "A paragraph about an idea", task: "Choose something you learned this week. Explain it to a curious friend in 100 to 150 words.", checklist: ["It opens with something surprising or concrete", "There is one example", "No sentence is longer than 25 words"], model: "Did you know that you see almost nothing sharply? Only the centre of your eye has high resolution, an area about the size of your thumbnail at arm's length. Everything else is blurry, yet you never notice. Your eyes jump three or four times a second, and your brain fills in the rest from memory and expectation.\n\nTry this: look at one word in this sentence and don't move your eyes. How many other words can you read? Probably two or three.\n\nWhat I like about this is that seeing feels like opening a window, but it's closer to making a very good guess." },
  { title: "A message after an absence", task: "Write to a former colleague you haven't spoken to for a year. Say how you are, and suggest a call. 70 to 100 words.", checklist: ["The tone is warm and not apologetic", "One detail about your life now", "A clear, easy suggestion"], model: "Hi Marta,\n\nIt's been a while! I was reading about isolates this morning and remembered our long argument about them, so I thought I'd say hello.\n\nI've had a quieter year than usual. I took a break from project work and used the time to study, and it has been good for me.\n\nI'd love to hear what you're working on. Would you be up for a short call next week? Any afternoon works for me.\n\nAlex" },
];
