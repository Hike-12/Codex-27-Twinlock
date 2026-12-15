import type { State } from "./game/engine";
import type { Turn } from "./game/session";

let context: AudioContext | undefined;
const key = "twinlock-sound";

export function readSound() {
  try {
    return localStorage.getItem(key) !== "off";
  } catch {
    return true;
  }
}

// Start the context from a key press or touch, before React commits the move.
export function enableAudio() {
  if (!window.AudioContext) return;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
  } catch {
    // Input still works if the device has no audio output.
  }
}

export function setAudio(enabled: boolean) {
  if (enabled) {
    enableAudio();
    if (context) tone(context, 630, 630, 0.035, 0.1);
  } else {
    void context?.close().catch(() => {});
    context = undefined;
  }
  try {
    localStorage.setItem(key, enabled ? "on" : "off");
  } catch {
    // A private window may only allow a session preference.
  }
}

function tone(
  audio: AudioContext,
  startHz: number,
  endHz: number,
  volume: number,
  duration: number,
  delay = 0,
) {
  const start = audio.currentTime + delay;
  const source = audio.createOscillator();
  const output = audio.createGain();
  source.frequency.setValueAtTime(startHz, start);
  source.frequency.exponentialRampToValueAtTime(endHz, start + duration);
  output.gain.setValueAtTime(0, start);
  output.gain.linearRampToValueAtTime(volume, start + 0.003);
  output.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(output).connect(audio.destination);
  source.start(start);
  source.stop(start + duration);
}

export function playTurn(turn: Turn, current: State, solved: boolean) {
  const audio = context;
  if (!audio) return;
  const { from } = turn;
  if (from !== current) {
    tone(audio, 660, 350, 0.055, 0.075);
    tone(audio, 1240, 880, 0.018, 0.034);
  }
  if (current.left === from.left || current.right === from.right) {
    tone(audio, 158, 67, 0.1, 0.12);
  }
  if (solved) {
    [523.25, 659.25, 783.99, 1046.5].forEach((pitch, index) => {
      tone(audio, pitch, pitch, 0.062, 0.56, 0.055 + index * 0.085);
    });
  } else if (current.gateStates & ~from.gateStates) {
    tone(audio, 784, 784, 0.05, 0.25, 0.025);
    tone(audio, 1175, 1175, 0.03, 0.22, 0.09);
  }
}
