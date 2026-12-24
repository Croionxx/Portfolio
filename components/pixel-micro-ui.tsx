import type { ProjectCategory } from "@/lib/projects";

export function PixelLed({
  tone = "cobalt",
}: {
  tone?: "cobalt" | "thermal";
}) {
  const fill = tone === "thermal" ? "#f97316" : "#225bff";
  return (
    <svg
      aria-hidden="true"
      width="8"
      height="8"
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      className="pixel-led shrink-0"
    >
      <rect x="2" y="1" width="4" height="6" fill={fill} />
      <rect x="1" y="2" width="6" height="4" fill={fill} />
      <rect x="2" y="2" width="2" height="2" fill="#f2f4f8" fillOpacity="0.65" />
    </svg>
  );
}

const TRACK_MATRICES: Record<ProjectCategory, string[]> = {
  "THERMAL / CFD": [
    "..1111..",
    ".1....1.",
    "1.1111.1",
    "1.1..1.1",
    "1.1111.1",
    ".1....1.",
    "..1111..",
    "........",
  ],
  "CHASSIS & CAD": [
    "..1111..",
    ".1....1.",
    "1..11..1",
    "1.1..1.1",
    "1..11..1",
    ".1....1.",
    "..1111..",
    "........",
  ],
  "EMBEDDED & CONTROL": [
    ".1.11.1.",
    "11111111",
    ".1....1.",
    "11.11.11",
    ".1....1.",
    "11111111",
    ".1.11.1.",
    "........",
  ],
  "SCI-COMPUTING": [
    "1.......",
    "1.....1.",
    "1...11..",
    "1..1....",
    "1.1.....",
    "11......",
    "11111111",
    "........",
  ],
};

export function PixelTrackIcon({
  category,
  size = 16,
}: {
  category: ProjectCategory;
  size?: 16 | 24;
}) {
  const rows = TRACK_MATRICES[category];
  const color = category === "THERMAL / CFD" ? "#f97316" : "#8a91a0";

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      className="shrink-0"
    >
      {rows.map((row, y) =>
        row.split("").map((cell, x) =>
          cell === "1" ? (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width="1"
              height="1"
              fill={color}
            />
          ) : null,
        ),
      )}
    </svg>
  );
}
