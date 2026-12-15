import { initialState, isSolved, step } from "./engine.ts";
import type { Direction, State } from "./engine.ts";
import { levels } from "./levels.ts";
import pars from "./pars.json";

const parById: Record<string, number> = pars;
export const parFor = (index: number) => parById[levels[index].id];
export type Scores = Partial<Record<string, number>>;

export type Turn = { input: Direction; from: State };
type Session = {
  index: number;
  history: State[];
  scores: Scores;
  turn?: Turn;
};

type Action =
  | { type: "move"; input: Direction }
  | { type: "undo" | "restart" }
  | { type: "level"; index: number };

function start(index: number, scores: Scores): Session {
  return { index, history: [initialState(levels[index])], scores };
}

const scoreKey = "twinlock-best-scores";

export function loadGame(): Session {
  const scores: Scores = {};
  try {
    const stored = JSON.parse(localStorage.getItem(scoreKey) ?? "{}");
    levels.forEach(({ id }, index) => {
      const best = stored?.[id];
      if (Number.isSafeInteger(best) && best >= parFor(index))
        scores[id] = best;
    });
  } catch {
    // The campaign also works when the browser blocks storage.
  }
  return start(0, scores);
}

export function saveScores(scores: Scores) {
  try {
    localStorage.setItem(scoreKey, JSON.stringify(scores));
  } catch {
    // Keep this session's scores in memory.
  }
}

export function play(game: Session, action: Action): Session {
  const { index, history, scores } = game;
  const level = levels[index];
  const from = history[history.length - 1];
  switch (action.type) {
    case "level":
      if (action.index === index && !isSolved(level, from)) return game;
      return start(action.index, scores);
    case "restart":
      return start(index, scores);
    case "undo":
      return {
        ...game,
        history: history.length > 1 ? history.slice(0, -1) : history,
        turn: undefined,
      };
    case "move": {
      if (isSolved(level, from)) return game;
      const next = step(level, from, action.input);
      const turn = { input: action.input, from };
      if (next === from) return { ...game, turn };

      const moves = history.length;
      const improved =
        isSolved(level, next) && moves < (scores[level.id] ?? Infinity);
      return {
        index,
        history: [...history, next],
        scores: improved ? { ...scores, [level.id]: moves } : scores,
        turn,
      };
    }
  }
}
