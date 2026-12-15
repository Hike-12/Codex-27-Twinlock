import {
  directions,
  initialState,
  isSolved,
  step,
} from "../src/game/engine.ts";
import type { Direction, Level, State } from "../src/game/engine.ts";

const inputs = Object.keys(directions) as Direction[];

function encode(state: State) {
  return [...state.left, ...state.right, state.gateStates].join(",");
}

export function solve(level: Level): Direction[] | null {
  const start = initialState(level);
  const queue = [start];
  const parents = new Map<string, { key: string; input: Direction } | null>([
    [encode(start), null],
  ]);

  for (let cursor = 0; cursor < queue.length; cursor++) {
    const state = queue[cursor];
    const key = encode(state);
    if (isSolved(level, state)) {
      const path: Direction[] = [];
      for (
        let parent = parents.get(key);
        parent;
        parent = parents.get(parent.key)
      ) {
        path.push(parent.input);
      }
      return path.reverse();
    }
    for (const input of inputs) {
      const next = step(level, state, input);
      if (next === state) continue;
      const nextKey = encode(next);
      if (parents.has(nextKey)) continue;
      parents.set(nextKey, { key, input });
      queue.push(next);
    }
  }
  return null;
}
