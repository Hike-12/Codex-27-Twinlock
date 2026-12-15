import { useEffect, useRef } from "react";
import type { Board, Level, Point, Side, State, Wall } from "./game/engine";
import {
  chamberDirection,
  columns,
  directions,
  gateOpen,
  isIce,
  rows,
  sameCell,
} from "./game/engine";
import type { Turn } from "./game/session";
import { Icon } from "./Icon";

const tile = 80;
const width = columns * tile;
const height = rows * tile;
const cells: Point[] = Array.from({ length: columns * rows }, (_, i) => [
  i % columns,
  Math.floor(i / columns),
]);

function cell([x, y]: Point) {
  return `translate(${(x + 0.5) * tile} ${(y + 0.5) * tile})`;
}

function address([x, y]: Point) {
  return String.fromCharCode(65 + x) + (y + 1);
}

function wallPath([x, y, axis, length = 1]: Wall) {
  return `M${x * tile} ${y * tile}${axis}${length * tile}`;
}

function Gates({ board, gateStates }: { board: Board; gateStates: number }) {
  return (
    <>
      {board.plates?.map(({ cell: position, id }) => (
        <g
          className="plate"
          data-number={id}
          data-open={gateOpen(gateStates, id)}
          transform={cell(position)}
          key={id}
        >
          <circle r="28" />
          <circle r="21" />
          <text y="1">{id}</text>
        </g>
      ))}
      {board.gates?.map(({ wall, id }) => {
        const [x, y, axis, length = 1] = wall;
        const cx = tile * (x + (axis === "h" ? length / 2 : 0));
        const cy = tile * (y + (axis === "v" ? length / 2 : 0));
        return (
          <g
            className="gate"
            data-testid={`gate-${id}`}
            key={id}
            data-number={id}
            data-open={gateOpen(gateStates, id)}
          >
            <path d={wallPath(wall)} />
            <g transform={`translate(${cx} ${cy})`}>
              <circle r="14" />
              <text y="1">{id}</text>
            </g>
          </g>
        );
      })}
    </>
  );
}

function BoardSurface({ board, side }: { board: Board; side: Side }) {
  const walls = `M0 0H${width}V${height}H0Z ${board.walls.map(wallPath).join(" ")}`;
  const wallId = `walls-${side}`;
  return (
    <>
      <defs>
        <pattern
          id={`grid-${side}`}
          width={tile}
          height={tile}
          patternUnits="userSpaceOnUse"
        >
          <circle className="grid-dot" cx={tile / 2} cy={tile / 2} r="3.4" />
        </pattern>
        <path d={walls} id={wallId} />
      </defs>
      <rect className="maze-floor" width={width} height={height} />
      {board.ice &&
        cells
          .filter((position) => isIce(board, position))
          .map((position) => (
            <g
              key={position.join(",")}
              transform={cell(position)}
              className="ice"
            >
              <rect width={tile} height={tile} x={-tile / 2} y={-tile / 2} />
              <path d="m-25 6 29-29M-20 14l9-9m14 9 19-19" />
            </g>
          ))}
      <rect width={width} height={height} fill={`url(#grid-${side})`} />
      <g className="walls">
        <use href={`#${wallId}`} className="walls-depth" y="3" />
        <use href={`#${wallId}`} />
      </g>
    </>
  );
}

function Trail({ history, side }: { history: State[]; side: Side }) {
  const dots = [];
  for (let i = history.length - 2; i >= 0 && dots.length < 4; i--) {
    const point = history[i][side];
    if (sameCell(point, history[i + 1][side])) continue;
    dots.push(
      <circle
        key={i}
        transform={cell(point)}
        r={6 - dots.length}
        fillOpacity={0.55 - dots.length * 0.12}
      />,
    );
  }
  return <g className="trail">{dots}</g>;
}

function Player({
  side,
  level,
  position,
  turn,
}: {
  side: Side;
  level: Level;
  position: Point;
  turn?: Turn;
}) {
  const body = useRef<SVGGElement>(null);
  const arrived = sameCell(position, level[side].exit);
  const [dx, dy] = turn
    ? directions[chamberDirection(level, side, turn.input)]
    : [side === "left" ? 1 : -1, 0];
  useEffect(() => {
    if (
      !turn ||
      !sameCell(turn.from[side], position) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const motion = body.current?.animate(
      [
        { transform: "translate(0, 0)" },
        { transform: `translate(${dx * 9}px, ${dy * 9}px)`, offset: 0.32 },
        { transform: `translate(${dx * -2}px, ${dy * -2}px)`, offset: 0.74 },
        { transform: "translate(0, 0)" },
      ],
      { duration: 150, easing: "ease-out" },
    );
    return () => motion?.cancel();
  }, [turn, position, side, dx, dy]);

  return (
    <g
      className="player"
      data-moving={!!turn}
      style={{
        transform: `translate(${(position[0] + 0.5) * tile}px, ${(position[1] + 0.5) * tile}px)`,
      }}
    >
      <g ref={body}>
        <Twin arrived={arrived} dx={dx} dy={dy} />
      </g>
    </g>
  );
}

export function Twin({
  arrived,
  dx = 0,
  dy = 0,
}: {
  arrived: boolean;
  dx?: number;
  dy?: number;
}) {
  return (
    <g transform="translate(0 1)">
      <ellipse className="twin-shadow" cy="25" rx="26" ry="5" />
      <path
        className="shackle"
        d={
          arrived
            ? "M-14-4v-12a11 11 0 0 1 21-5"
            : "M-14-5v-6a14 14 0 0 1 28 0v6"
        }
      />
      <rect
        className="twin-depth"
        x="-24"
        y="-10"
        width="48"
        height="37"
        rx="8"
      />
      <rect
        className="twin-face"
        x="-24"
        y="-11"
        width="48"
        height="34"
        rx="8"
      />
      <path className="twin-rim" d="M-21-3q0-5 6-5h12" />
      {arrived ? (
        <path className="happy-eyes" d="M-15 9q5-11 10 0M5 9q5-11 10 0" />
      ) : (
        <g className="eyes">
          {[-9, 9].map((x) => (
            <g key={x} transform={`translate(${x} 6)`}>
              <ellipse rx="8.5" ry="10.5" />
              <ellipse
                className="pupil"
                cx={dx * 3}
                cy={dy * 4}
                rx="4.5"
                ry="6"
              />
            </g>
          ))}
        </g>
      )}
    </g>
  );
}

export function ExitMark() {
  return (
    <g className="exit-mark">
      <path className="flag-pole" d="M-16 22v-46M-25 23h20" />
      <path d="M-14-24h40v30h-40z" />
      <path
        className="checks"
        d="M-14-24h10v10h-10zm20 0h10v10H6zM-4-14H6v10H-4zm20 0h10v10H16zM-14-4h10V6h-10zM6-4h10V6H6z"
      />
    </g>
  );
}

export function Maze({
  side,
  level,
  history,
  turn,
}: {
  side: Side;
  level: Level;
  history: State[];
  turn?: Turn;
}) {
  const board = level[side];
  const current = history[history.length - 1];
  const position = current[side];
  const arrived = sameCell(position, board.exit);
  const blocked = turn && sameCell(turn.from[side], position);
  const title = side === "left" ? "Left Chamber" : "Right Chamber";
  const mirrored = level.mirrored && side === "right";
  return (
    <section className={`chamber chamber--${side}`} aria-label={title}>
      <div className="board">
        <div className="chamber-heading">
          <h2>{title}</h2>
          <div className="chamber-flags">
            {mirrored && (
              <span>
                <Icon name="mirror" />X reversed
              </span>
            )}
            {board.ice && (
              <span>
                <Icon name="ice" />
                Ice
              </span>
            )}
            {arrived && (
              <span className="at-exit">
                <Icon name="check" />
                On exit
              </span>
            )}
          </div>
        </div>
        <span className="sr-only" data-testid={`${side}-position`}>
          {address(position)}
        </span>
        <svg
          className="maze"
          data-blocked={!!blocked}
          role="img"
          aria-label={`${title}, twin on ${address(position)}, exit on ${address(board.exit)}`}
          viewBox={`-8 -8 ${width + 16} ${height + 22}`}
        >
          <BoardSurface board={board} side={side} />
          <Trail history={history} side={side} />
          <Gates board={board} gateStates={current.gateStates} />
          <g transform={cell(board.exit)} data-arrived={arrived}>
            <ExitMark />
          </g>
          <Player side={side} level={level} position={position} turn={turn} />
        </svg>
      </div>
    </section>
  );
}
