import type { RefObject } from "react";
import { levels } from "./game/levels";
import { parFor } from "./game/session";
import type { Scores } from "./game/session";
import { Icon } from "./Icon";
import { ExitMark, Twin } from "./Maze";

type PanelRef = RefObject<HTMLDialogElement | null>;
export const pad = (n: number) => String(n).padStart(2, "0");

function Close({ label }: { label: string }) {
  return (
    <form method="dialog">
      <button className="button icon-button" aria-label={label}>
        <Icon name="close" />
      </button>
    </form>
  );
}

export function Levels({
  panel,
  index,
  scores,
  select,
}: {
  panel: PanelRef;
  index: number;
  scores: Scores;
  select: (index: number) => void;
}) {
  const count = Object.keys(scores).length;
  return (
    <dialog
      ref={panel}
      className="panel drawer"
      aria-labelledby="levels-heading"
      onClick={(event) => {
        if (event.target === event.currentTarget) panel.current?.close();
      }}
    >
      <div className="drawer-inner">
        <div className="panel-heading">
          <h2 id="levels-heading">Level select</h2>
          <Close label="Close level select" />
        </div>
        <p className="drawer-count">
          {count} of {levels.length} cleared
        </p>
        <ol className="level-list">
          {levels.map((level, number) => {
            const best = scores[level.id];
            const par = parFor(number);
            const perfect = best === par;
            return (
              <li key={level.id}>
                <button
                  className="level-row"
                  aria-current={number === index ? "step" : undefined}
                  onClick={() => {
                    panel.current?.close();
                    select(number);
                  }}
                >
                  <span className="level-number">{pad(number + 1)}</span>
                  <span className="level-name">{level.name}</span>
                  {best && (
                    <span className={perfect ? "badge badge--par" : "badge"}>
                      <Icon name={perfect ? "star" : "check"} />
                      <span className="sr-only">
                        {perfect ? "Cleared at par" : "Cleared"}
                      </span>
                      {best}
                    </span>
                  )}
                  <span className="level-par">Par {par}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="star-key">
          <Icon name="star" /> Match par to earn a star.
        </p>
      </div>
    </dialog>
  );
}

export function Help({ panel }: { panel: PanelRef }) {
  return (
    <dialog
      ref={panel}
      className="panel help"
      aria-labelledby="help-heading"
      onClick={(event) => {
        if (event.target === event.currentTarget) panel.current?.close();
      }}
    >
      <div className="help-inner">
        <div className="panel-heading">
          <h2 id="help-heading">How to play</h2>
          <Close label="Close instructions" />
        </div>
        <div className="instructions">
          <p>
            <Icon name="link" />
            Swipe or use the arrow keys or WASD to move both twins. A wall stops
            only the twin that hits it.
          </p>
          <p>
            <svg aria-hidden="true" viewBox="-30 -30 60 60">
              <ExitMark />
            </svg>
            Get both twins onto their flags at once. The first twin can still
            move off its flag.
          </p>
          <p>
            <span className="plate-key">1</span>Step on a plate to open the
            matching gate in the other maze. Step on it again to close it.
          </p>
          <p>
            <Icon name="mirror" />
            With X reversed, press left and the right twin goes right. Up and
            down work as usual.
          </p>
          <p>
            <Icon name="ice" />
            Ice slides you to the next wall in one move.
          </p>
          <p>
            <Icon name="star" />
            Par is the fewest moves it takes to finish. If both twins hit a
            wall, the move is free.
          </p>
        </div>
        <div className="help-keys">
          <span>
            <kbd>Z</kbd> or <kbd>Backspace</kbd> Undo
          </span>
          <span>
            <kbd>R</kbd> Restart
          </span>
        </div>
      </div>
    </dialog>
  );
}

export function Result({
  index,
  moves,
  cleared,
  proceed,
}: {
  index: number;
  moves: number;
  cleared: number;
  proceed: () => void;
}) {
  const par = parFor(index);
  const last = index === levels.length - 1;
  const complete = last && cleared === levels.length;
  return (
    <section className="result-layer" aria-label="Level result">
      <div className="result">
        <svg className="finish" viewBox="-88 -54 176 92" aria-hidden="true">
          <g transform="translate(-36 4) rotate(-12)">
            <Twin arrived />
          </g>
          <g transform="translate(36 4) scale(-1 1) rotate(-12)">
            <Twin arrived />
          </g>
          <g transform="translate(-16 -54) scale(1.33)">
            <Icon name={moves === par ? "star" : "check"} />
          </g>
        </svg>
        <p className="eyebrow">
          {complete ? `All ${levels.length} levels` : `Level ${pad(index + 1)}`}
        </p>
        <h2>
          {complete
            ? "Campaign complete"
            : moves === par
              ? "Right on par"
              : "Level clear"}
        </h2>
        <p className="result-score">
          {moves} moves <span>/</span> Par {par}
        </p>
        <button
          className="button primary advance"
          aria-keyshortcuts="Enter Space"
          onClick={proceed}
          autoFocus
        >
          {last ? "View levels" : "Next level"} <Icon name="right" />
        </button>
        <p className="advance-hint">
          <kbd>Space</kbd> or <kbd>Enter</kbd>
        </p>
      </div>
    </section>
  );
}
