export const floorWidth = 960;
export const floorHeight = 518;
export const workflowRoles = ["analyst", "editor", "reviewer"] as const;
export type WorkflowRole = (typeof workflowRoles)[number];

const rooms = [
  { role: "analyst", x: 0, y: 189, floor: "#819d99", light: "#bdcfc9", shade: "#587978", accent: "#84d7c6" },
  { role: "editor", x: 278, y: 189, floor: "#a49881", light: "#d8cbb1", shade: "#796a54", accent: "#f1c97e" },
  { role: "reviewer", x: 278, y: 0, floor: "#7d95a6", light: "#afc6d5", shade: "#536c84", accent: "#87c9ed" },
] as const;

type Point = [number, number];

function iso(x: number, y: number, z = 0): Point {
  return [356 + x * .985 - y * .855, 86 + x * .385 + y * .425 - z];
}

export function markerPosition(role: WorkflowRole) {
  const room = rooms.find((item) => item.role === role)!;
  return position(iso(room.x + 135, room.y + 101, 80));
}

export function meetingPosition() {
  return position(iso(126, 87, 55));
}

function position([x, y]: Point) {
  return { left: `${100 * x / floorWidth}%`, top: `${100 * y / floorHeight}%` };
}

function polygon(ctx: CanvasRenderingContext2D, points: Point[], fill: string, stroke?: string) {
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function tile(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, depth: number, fill: string, z = 0, stroke?: string) {
  polygon(ctx, [iso(x, y, z), iso(x + width, y, z), iso(x + width, y + depth, z), iso(x, y + depth, z)], fill, stroke);
}

function block(
  ctx: CanvasRenderingContext2D, x: number, y: number, z: number,
  width: number, depth: number, height: number, colors: readonly [string, string, string],
) {
  const top = z + height;
  polygon(ctx, [iso(x, y + depth, z), iso(x + width, y + depth, z), iso(x + width, y + depth, top), iso(x, y + depth, top)], colors[1]);
  polygon(ctx, [iso(x + width, y, z), iso(x + width, y + depth, z), iso(x + width, y + depth, top), iso(x + width, y, top)], colors[2]);
  tile(ctx, x, y, width, depth, colors[0], top);
}

function dot(ctx: CanvasRenderingContext2D, [x, y]: Point, rx: number, ry: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function plant(ctx: CanvasRenderingContext2D, x: number, y: number) {
  dot(ctx, iso(x + 3, y + 3), 15, 6, "#253e342f");
  block(ctx, x - 6, y - 6, 0, 12, 12, 15, ["#ded4b3", "#9d845a", "#b6a075"]);
  dot(ctx, iso(x, y, 24), 9, 15, "#3d8c62");
  dot(ctx, iso(x - 5, y, 33), 7, 9, "#6bb57b");
}

function desk(ctx: CanvasRenderingContext2D, x: number, y: number, palette: typeof rooms[number], active: boolean) {
  tile(ctx, x - 19, y - 16, 116, 100, active ? "#214d47" : palette.shade, 1);
  tile(ctx, x, y + 20, 84, 36, "#384a423b", 1.5);
  for (const [lx, ly] of [[x + 3, y + 3], [x + 71, y + 3], [x + 3, y + 30], [x + 71, y + 30]]) {
    block(ctx, lx, ly, 0, 5, 5, 29, ["#465954", "#354841", "#54675d"]);
  }
  block(ctx, x, y, 28, 79, 38, 6, ["#eddfbd", "#9e8355", "#b59865"]);
  block(ctx, x + 17, y + 7, 34, 26, 13, 3, ["#34473d", "#293a33", "#5a7465"]);
  block(ctx, x + 26, y + 11, 37, 8, 7, 11, ["#425c52", "#243a31", "#4d655d"]);
  block(ctx, x + 11, y + 6, 46, 41, 5, 20, ["#76948a", "#263a36", "#4d6c61"]);
  polygon(ctx, [iso(x + 14, y + 11, 49), iso(x + 49, y + 11, 49), iso(x + 49, y + 11, 63), iso(x + 14, y + 11, 63)], active ? "#b8eca9" : "#83ada7");
  tile(ctx, x + 24, y + 24, 21, 7, "#566861", 35);
  tile(ctx, x + 58, y + 21, 13, 12, "#faf3da", 35);
  block(ctx, x + 32, y + 56, 6, 22, 23, 16, ["#43594f", "#293d34", "#516d5b"]);
  dot(ctx, iso(x + 43, y + 63, 31), 10, 11, palette.accent);
  dot(ctx, iso(x + 43, y + 62, 46), 7, 8, "#ecc59a");
  dot(ctx, iso(x + 43, y + 62, 50), 7, 5, "#4d4934");
}

function flooring(ctx: CanvasRenderingContext2D, x: number, y: number, tint: string) {
  tile(ctx, x + 2, y + 2, 272, 184, tint);
  for (let tx = 2; tx < 274; tx += 34) {
    for (let ty = 2; ty < 186; ty += 31) {
      tile(ctx, x + tx, y + ty, Math.min(34, 274 - tx), Math.min(31, 186 - ty),
        (Math.floor(tx / 34) + Math.floor(ty / 31)) % 2 ? "#ffffff09" : "#101c2909", .2, "#f7fbef18");
    }
  }
}

function meetingRoom(ctx: CanvasRenderingContext2D) {
  const chairs = ["#71829a", "#34465b", "#586c82"] as const;
  tile(ctx, 40, 42, 181, 104, "#5e687a", 1);
  for (const x of [72, 113, 154, 195]) {
    block(ctx, x, 47, 5, 15, 17, 13, chairs);
    block(ctx, x, 124, 5, 15, 17, 13, chairs);
    block(ctx, x, 138, 11, 15, 4, 17, chairs);
  }
  block(ctx, 63, 64, 0, 7, 8, 24, chairs);
  block(ctx, 205, 103, 0, 7, 8, 24, chairs);
  block(ctx, 58, 63, 22, 159, 56, 6, ["#dbcaa0", "#8d795f", "#a89372"]);
  tile(ctx, 84, 83, 22, 13, "#edf0df", 29);
  tile(ctx, 157, 89, 15, 13, "#273f58", 29);
  block(ctx, 64, 9, 20, 118, 4, 18, ["#97acba", "#324b6a", "#4b667e"]);
  block(ctx, 72, 13, 23, 102, 1, 11, ["#8cc6df", "#638caf", "#739bb5"]);
  plant(ctx, 38, 158);
}

export function drawOffice(canvas: HTMLCanvasElement, occupied: WorkflowRole[]) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(canvas.width / floorWidth, 0, 0, canvas.height / floorHeight, 0, 0);
  ctx.clearRect(0, 0, floorWidth, floorHeight);

  ctx.save();
  ctx.shadowColor = "#050b13d4";
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 23;
  tile(ctx, 0, 0, 556, 375, "#283a45", -14);
  ctx.restore();
  block(ctx, 0, 0, -14, 556, 375, 14, ["#a6b0ad", "#4e606b", "#788791"]);
  flooring(ctx, 0, 0, "#929bab");
  for (const room of rooms) {
    flooring(ctx, room.x, room.y, room.floor);
  }
  block(ctx, 0, 0, 0, 556, 8, 44, ["#cddbe0", "#758b9d", "#a1b5c3"]);
  block(ctx, 0, 8, 0, 8, 353, 35, ["#bfcdd0", "#788e98", "#9aaeb3"]);
  block(ctx, 274, 11, 0, 7, 115, 34, ["#c7d4da", "#708592", "#9ab0bb"]);
  meetingRoom(ctx);

  for (const room of [...rooms].reverse()) {
    if (room.y > 0) {
      block(ctx, room.x + 8, room.y, 0, 134, 5, 24, [room.light, room.shade, room.floor]);
    }
    block(ctx, room.x + 15, room.y + 21, 0, 38, 17, 20, ["#d2c2a8", "#876f58", "#a29072"]);
    block(ctx, room.x + 20, room.y + 24, 20, 10, 10, 5, ["#eadcaa", "#9a906b", "#b1a484"]);
    tile(ctx, room.x + 169, room.y + 132, 65, 27, room.shade, 1.4);
    block(ctx, room.x + 193, room.y + 132, 0, 39, 16, 16, [room.light, room.shade, room.floor]);
    plant(ctx, room.x + 226, room.y + 44);
    desk(ctx, room.x + 88, room.y + 68, room, occupied.includes(room.role));
    plant(ctx, room.x + 50, room.y + 147);
  }
}
