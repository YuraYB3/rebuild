/** Reads English aloud with the voice that is built into the device. */
export function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/^to /, "to ").replace(/\(.*?\)/g, ""));
  u.lang = "en-GB";
  u.rate = 0.92;
  const voices = window.speechSynthesis.getVoices();
  u.voice = voices.find((v) => v.lang === "en-GB") ?? voices.find((v) => v.lang.startsWith("en")) ?? null;
  window.speechSynthesis.speak(u);
}
