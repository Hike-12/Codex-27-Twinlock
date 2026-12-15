const paths = {
  up: "M12 20V4m-7 7 7-7 7 7",
  down: "M12 4v16m-7-7 7 7 7-7",
  left: "M20 12H4m7-7-7 7 7 7",
  right: "M4 12h16m-7-7 7 7-7 7",
  undo: "m9 4-6 6 6 6M3 10h11a6 6 0 0 1 6 6v3",
  restart: "M3 4v6h6M3.5 10a9 9 0 1 1 1 7",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14",
  muted: "M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6",
  levels: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-3-13a3 3 0 1 1 4.2 2.7c-.8.4-1.2.9-1.2 1.8m0 3h.01",
  close: "m6 6 12 12M18 6 6 18",
  check: "m4 12 5 5L20 6",
  star: "m12 2 3 6.3 7 .95-5.1 4.9 1.3 7-6.2-3.4-6.2 3.4 1.3-7L2 9.25l7-.95z",
  mirror: "M12 2v3m0 5v4m0 5v3M8 7v10l-6-5zM16 7v10l6-5z",
  ice: "M12 2v20m-3-18 3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 17 21 7M4 11l3-1-1-4m12 0-1 4 3 1M4 13l3 1-1 4m12 0-1-4 3-1",
  link: "M10 13a4 4 0 0 0 6 .3l4-4a4 4 0 0 0-5.7-5.7L12 6m2 5a4 4 0 0 0-6-.3l-4 4a4 4 0 0 0 5.7 5.7L12 18",
  keyReturn: "M20 5v9H4m5-5-5 5 5 5",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
