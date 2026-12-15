import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { isSolved, sameCell } from "./game/engine";
import type { Direction } from "./game/engine";
import { levels } from "./game/levels";
import { loadGame, parFor, play, saveScores } from "./game/session";
import { Icon } from "./Icon";
import { Maze } from "./Maze";
import { Help, Levels, pad, Result } from "./Panels";
import { enableAudio, playTurn, readSound, setAudio } from "./sound";

const keys: Readonly<Record<string, Direction>> = {
  arrowup: "up",
  w: "up",
  arrowleft: "left",
  a: "left",
  arrowdown: "down",
  s: "down",
  arrowright: "right",
  d: "right",
};
const arrows: Direction[] = ["left", "up", "down", "right"];

function useSwipe(move: (input: Direction) => void) {
  const surface = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  useEffect(() => {
    const board = surface.current;
    // A native fling can swallow the first tap after a swipe. Keep pinch zoom available.
    function preventFling(event: TouchEvent) {
      if (event.touches.length === 1 && event.cancelable)
        event.preventDefault();
    }
    board?.addEventListener("touchmove", preventFling, { passive: false });
    return () => board?.removeEventListener("touchmove", preventFling);
  }, []);

  return {
    ref: surface,
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (!event.isPrimary || event.button !== 0) {
        start.current = null;
        return;
      }
      start.current = {
        x: event.clientX,
        y: event.clientY,
        id: event.pointerId,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      const origin = start.current;
      if (!origin || event.pointerId !== origin.id) return;
      start.current = null;
      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
      else move(dy > 0 ? "down" : "up");
    },
    onPointerCancel() {
      start.current = null;
    },
  };
}

export function App() {
  const [game, dispatch] = useReducer(play, undefined, loadGame);
  const [soundOn, setSoundOn] = useState(readSound);
  const drawer = useRef<HTMLDialogElement>(null);
  const guide = useRef<HTMLDialogElement>(null);
  const { history, scores, index, turn } = game;
  const level = levels[index];
  const moves = history.length - 1;
  const current = history[moves];
  const solved = isSolved(level, current);

  function move(input: Direction) {
    if (solved) return;
    if (soundOn) enableAudio();
    dispatch({ type: "move", input });
  }

  function proceed() {
    if (index + 1 < levels.length)
      dispatch({ type: "level", index: index + 1 });
    else drawer.current?.showModal();
  }

  const swipe = useSwipe(move);
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (
      drawer.current?.open ||
      guide.current?.open ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing
    )
      return;

    const key = event.key.toLowerCase();
    if (Object.hasOwn(keys, key)) {
      event.preventDefault();
      move(keys[key]);
    } else if (key === "z" || key === "backspace") {
      event.preventDefault();
      if (!event.repeat) dispatch({ type: "undo" });
    } else if (key === "r") {
      if (!event.repeat) dispatch({ type: "restart" });
    } else if (solved && (key === " " || key === "enter")) {
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (!event.repeat) proceed();
    }
  });

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => {
    if (turn) playTurn(turn, current, solved);
  }, [turn, current, solved]);

  useEffect(() => saveScores(scores), [scores]);

  const leftBlocked = turn && sameCell(current.left, turn.from.left);
  const rightBlocked = turn && sameCell(current.right, turn.from.right);
  const status = solved
    ? `Level clear in ${moves} moves. Par ${parFor(index)}.`
    : leftBlocked && rightBlocked
      ? "Both twins blocked"
      : leftBlocked
        ? "Left twin blocked"
        : rightBlocked
          ? "Right twin blocked"
          : turn
            ? "Both twins moved"
            : level.name;

  return (
    <>
      <header className="hud">
        <div className="chapter">
          <div className="brand">
            <span className="sr-only">TWINLOCK</span>
            <span className="wordmark" aria-hidden="true">
              <span>TWINL</span>
              <img src="/twinlock.svg" width="48" height="54" alt="" />
              <span>CK</span>
            </span>
          </div>
          <div className="level">
            <p className="eyebrow">
              Level {pad(index + 1)} <span>/ {levels.length}</span>
            </p>
            <h1>{level.name}</h1>
          </div>
        </div>
        <div className="commands">
          <dl className="scoreboard">
            <div>
              <dt>Moves</dt>
              <dd data-testid="moves">{pad(moves)}</dd>
            </div>
            <div>
              <dt>Par</dt>
              <dd data-testid="par">{pad(parFor(index))}</dd>
            </div>
          </dl>
          <div className="actions">
            <button
              className="button action"
              disabled={!moves}
              aria-label="Undo"
              aria-keyshortcuts="Z Backspace"
              title="Undo (Z or Backspace)"
              onClick={() => dispatch({ type: "undo" })}
            >
              <Icon name="undo" />
              <span>Undo</span> <kbd>Z</kbd>
            </button>
            <button
              className="button action"
              aria-label="Restart"
              aria-keyshortcuts="R"
              title="Restart (R)"
              onClick={() => dispatch({ type: "restart" })}
            >
              <Icon name="restart" />
              <span>Restart</span> <kbd>R</kbd>
            </button>
          </div>
          <div className="options">
            <button
              className="button icon-button"
              aria-pressed={soundOn}
              title={soundOn ? "Turn sound off" : "Turn sound on"}
              aria-label={soundOn ? "Sound on" : "Sound off"}
              onClick={() => {
                setAudio(!soundOn);
                setSoundOn(!soundOn);
              }}
            >
              <Icon name={soundOn ? "sound" : "muted"} />
            </button>
            <button
              className="button levels-button"
              aria-label="Levels"
              aria-haspopup="dialog"
              title="Level select"
              onClick={() => drawer.current?.showModal()}
            >
              <Icon name="levels" />
              <span>Levels</span>
            </button>
          </div>
        </div>
      </header>

      <main className="stage">
        <div className="chambers" {...swipe}>
          <Maze side="left" level={level} history={history} turn={turn} />
          <Maze side="right" level={level} history={history} turn={turn} />
        </div>
        <span className="sr-only" role="status">
          {status}
        </span>
        {solved && (
          <Result
            index={index}
            moves={moves}
            cleared={Object.keys(scores).length}
            proceed={proceed}
          />
        )}
      </main>

      <footer className="controls">
        <div className="movement">
          <div className="keypad" role="group" aria-label="Movement">
            {arrows.map((direction) => (
              <button
                key={direction}
                className={`button arrow arrow--${direction}`}
                disabled={solved}
                aria-label={`Move ${direction}`}
                onClick={() => move(direction)}
              >
                <Icon name={direction} />
              </button>
            ))}
          </div>
          <span className="key-hint">
            or <strong>WASD</strong> to move
          </span>
          <span className="touch-hint">Or swipe either maze</span>
        </div>
        <div className="guidance">
          <p>{level.brief}</p>
          <button
            className="button how-to"
            aria-haspopup="dialog"
            aria-label="How to play"
            onClick={() => guide.current?.showModal()}
          >
            <Icon name="help" />
            <span>How to play</span>
          </button>
        </div>
      </footer>

      <Levels
        panel={drawer}
        index={index}
        scores={scores}
        select={(number) => dispatch({ type: "level", index: number })}
      />
      <Help panel={guide} />
    </>
  );
}
