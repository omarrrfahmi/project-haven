const paths = {
  home: "M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10",
  defense: "M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3ZM9 12l2 2 4-5",
  analyzer: "M4 5h16v12H9l-5 4V5Zm4 4h8M8 13h5",
  response: "M5 4h14v17H5V4Zm4-2h6v4H9V2ZM8 11h8M8 15h6",
  vault: "M5 9h14v12H5V9Zm3 0V6a4 4 0 0 1 8 0v3M12 13v4",
  links:
    "m9 15 6-6M8 17l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 7l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0",
  forensics: "M10 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 6 6M7 11h6M10 8v6",
  reports: "M5 3h10l4 4v14H5V3Zm9 0v5h5M8 12h8M8 16h6",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
  care: "M20 5c-3-3-6 0-8 2-2-2-5-5-8-2s0 8 8 15c8-7 11-12 8-15Z",
  star: "M12 1v22M1 12h22M4 4l16 16M4 20 20 4",
  arrow: "M5 12h14M13 6l6 6-6 6",
  check: "m5 12 4 4L20 5",
  moon: "M19 15A8 8 0 0 1 9 5a8 8 0 1 0 10 10Z",
};
export const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(
    paths[name] || paths.defense
  )
    .split("~")
    .map((d) => `<path d="${d}"/>`)
    .join("")}</svg>`;
