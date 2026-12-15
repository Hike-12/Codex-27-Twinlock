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
          <path className="grid-line" d={`M0 ${tile}V0H${tile}`} />
          <circle className="grid-dot" cx={tile / 2} cy={tile / 2} r="2.3" />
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
        <use href={`#${wallId}`} className="walls-shadow" y="6" />
        <use href={`#${wallId}`} className="walls-depth" y="4" />
        <use href={`#${wallId}`} className="walls-rim" y="-1" />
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
  useEffect(() => {
    if (
      !turn ||
      !sameCell(turn.from[side], position) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const direction = chamberDirection(level, side, turn.input);
    const [dx, dy] = directions[direction];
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
  }, [turn, position, side, level]);

  return (
    <g
      className="player"
      data-moving={!!turn}
      style={{
        transform: `translate(${(position[0] + 0.5) * tile}px, ${(position[1] + 0.5) * tile}px)`,
      }}
    >
      <g ref={body}>
        <rect
          className="twin-shadow"
          x="-23"
          y="-18"
          width="46"
          height="47"
          rx="9"
        />
        <rect
          className="twin-depth"
          x="-23"
          y="-22"
          width="46"
          height="47"
          rx="9"
        />
        <rect
          className="twin-face"
          x="-23"
          y="-25"
          width="46"
          height="45"
          rx="9"
        />
        <path className="twin-rim" d="M-20-17q1-6 7-6h26q6 0 7 6" />
        <path className="twin-eyes" d="M-8-7v10M8-7v10" />
      </g>
    </g>
  );
}

export function ExitMark() {
  return (
    <g className="exit-mark">
      <rect x="-25" y="-25" width="50" height="50" rx="5" />
      <path
        className="exit-frame"
        d="M-25-12v-9q0-4 4-4h9m24 0h9q4 0 4 4v9m0 24v9q0 4-4 4h-9m-24 0h-9q-4 0-4-4v-9"
      />
      <path
        className="exit-checks"
        d="M-15-15h10v10h-10zm20 0h10v10H5zM-5-5H5V5H-5zM-15 5h10v10h-10zM5 5h10v10H5z"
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
          <h2>
            <span className="split-mark" aria-hidden="true" />
            {title}
          </h2>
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
