/** Short synthesised cues, so there are no audio files to load. */
import { readStored, SOUND_KEY } from "@/lib/session";

let context: AudioContext | null = null;
function note(frequency: number, start: number, length: number, volume: number, type: OscillatorType = "sine") {
  if (!context) return;
  const at = context.currentTime + start, oscillator = context.createOscillator(), gain = context.createGain();
  oscillator.type = type; oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(volume, at + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  oscillator.connect(gain).connect(context.destination); oscillator.start(at); oscillator.stop(at + length);
}

export function playSound(cue: "bid" | "mine" | "sold" | "unsold" | "tick") {
  // Browsers refuse audio until the visitor has interacted with the page.
  if (readStored(SOUND_KEY) === "off" || navigator.userActivation?.hasBeenActive === false) return;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    if (cue === "bid") note(520, 0, 0.12, 0.05);
    if (cue === "mine") { note(620, 0, 0.12, 0.06); note(930, 0.06, 0.16, 0.05); }
    if (cue === "tick") note(1100, 0, 0.05, 0.03, "square");
    if (cue === "sold") { note(150, 0, 0.12, 0.22, "triangle"); note(150, 0.2, 0.18, 0.26, "triangle"); }
    if (cue === "unsold") { note(330, 0, 0.16, 0.05); note(247, 0.14, 0.24, 0.05); }
  } catch { /* no audio device */ }
}
