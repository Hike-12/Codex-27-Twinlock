export type Point = readonly [x: number, y: number];
export type Wall = readonly [
  x: number,
  y: number,
  axis: "h" | "v",
  length?: number,
];
export type Board = {
  start: Point;
  exit: Point;
  walls: readonly Wall[];
  gates?: readonly { wall: Wall; id: number }[];
  plates?: readonly { cell: Point; id: number }[];
  ice?: readonly Point[] | "all";
};
export type Side = "left" | "right";
export type Level = {
  id: string;
  name: string;
  brief: string;
  mirrored?: boolean;
  left: Board;
  right: Board;
};
export type State = {
  left: Point;
  right: Point;
  gateStates: number;
};

export const columns = 7;
export const rows = 7;
export const directions = {
  up: [0, -1],
  left: [-1, 0],
  down: [0, 1],
  right: [1, 0],
} as const;
export type Direction = keyof typeof directions;

export function sameCell(a: Point, b: Point) {
  return a[0] === b[0] && a[1] === b[1];
}

export function gateOpen(gateStates: number, id: number) {
  return (gateStates & (1 << id)) !== 0;
}

export function chamberDirection(
  level: Level,
  side: Side,
  input: Direction,
): Direction {
  if (side === "right" && level.mirrored) {
    if (input === "left") return "right";
    if (input === "right") return "left";
  }
  return input;
}

export function isIce(board: Board, cell: Point) {
  return (
    board.ice === "all" ||
    board.ice?.some((tile) => sameCell(tile, cell)) === true
  );
}

function toggledGate(board: Board, from: Point, to: Point) {
  if (sameCell(from, to)) return 0;
  const plate = board.plates?.find(({ cell }) => sameCell(cell, to));
  return plate ? 1 << plate.id : 0;
}

export function initialState(level: Level): State {
  const { left, right } = level;
  return {
    left: left.start,
    right: right.start,
    gateStates: 0,
  };
}

function crosses(from: Point, to: Point, wall: Wall) {
  const [x, y, axis, length = 1] = wall;
  if (axis === "v") {
    return (
      from[0] !== to[0] &&
      Math.max(from[0], to[0]) === x &&
      from[1] >= y &&
      from[1] < y + length
    );
  }
  return (
    from[1] !== to[1] &&
    Math.max(from[1], to[1]) === y &&
    from[0] >= x &&
    from[0] < x + length
  );
}

function advance(
  board: Board,
  from: Point,
  direction: Direction,
  gates: number,
) {
  const [dx, dy] = directions[direction];
  const to: Point = [from[0] + dx, from[1] + dy];
  const [x, y] = to;
  if (x < 0 || x >= columns || y < 0 || y >= rows) return from;
  if (board.walls.some((wall) => crosses(from, to, wall))) return from;
  if (
    board.gates?.some(
      ({ wall, id }) => !gateOpen(gates, id) && crosses(from, to, wall),
    )
  )
    return from;
  return to;
}

function move(board: Board, from: Point, direction: Direction, gates: number) {
  let position = advance(board, from, direction, gates);
  if (position === from || !isIce(board, position)) return position;

  // Once on ice, momentum carries the piece to the next barrier in this turn.
  while (true) {
    const next = advance(board, position, direction, gates);
    if (next === position) return position;
    position = next;
  }
}

export function step(level: Level, state: State, direction: Direction): State {
  const left = move(level.left, state.left, direction, state.gateStates);
  const right = move(
    level.right,
    state.right,
    chamberDirection(level, "right", direction),
    state.gateStates,
  );
  if (left === state.left && right === state.right) return state;

  // Both pieces finish their move before either plate affects the opposite gate.
  const gateStates =
    state.gateStates ^
    toggledGate(level.left, state.left, left) ^
    toggledGate(level.right, state.right, right);
  return { left, right, gateStates };
}

export function isSolved(level: Level, state: State) {
  return (
    sameCell(level.left.exit, state.left) &&
    sameCell(level.right.exit, state.right)
  );
}
