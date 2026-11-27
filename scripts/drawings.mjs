import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const names = {
  "fjord-residence": "Резиденция у фьорда",
  "northwood-house": "Дом «Нортвуд»",
  "skagen-retreat": "Дом «Скаген»",
  "nordic-courtyard": "Северный двор",
  "norr-boutique-hotel": "Бутик-отель «Норр»",
  "atelier-no-08": "Ателье № 08",
};
const architectural = new Set([
  "slab",
  "wall",
  "roof",
  "glazing",
  "frame",
  "stair",
  "furniture",
  "deck",
]);

function localCorners(part) {
  const [x, , z] = part.position,
    [w, , d] = part.size;
  const c = Math.cos(part.rotation),
    s = Math.sin(part.rotation);
  return [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
  ].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]);
}

function drawing(model, kind, floor) {
  const plan = ["plan", "roof", "materials", "organization"].includes(kind);
  const scale = Math.min(31, 800 / (model.extent * 1.25));
  const point = (x, y) =>
    `${(500 + x * scale).toFixed(1)},${(plan ? 235 + y * scale : 365 - y * scale).toFixed(1)}`;
  const polygon = (points, cls, fill) =>
    `<polygon class="${cls}" ${fill ? `style="fill:${fill}"` : ""} points="${points.map(([x, y]) => point(x, y)).join(" ")}"/>`;
  const section = model.section;
  let parts = model.parts.filter((part) => architectural.has(part.category));
  const tags = [];
  if (kind === "roof") {
    parts = parts.filter(
      (part) => part.category === "slab" || part.category === "roof",
    );
  } else if (plan) {
    parts = parts.filter(
      (part) =>
        part.category !== "roof" &&
        (part.level === floor || (floor === 0 && part.level === -1)),
    );
  } else if (kind === "section") {
    parts = parts
      .filter((part) => {
        const near = localCorners(part).map((corner) => corner[1]);
        return Math.min(...near) <= section;
      })
      .sort((a, b) => a.position[2] - b.position[2]);
  } else {
    parts = parts.sort((a, b) => a.position[2] - b.position[2]);
  }
  const order = { slab: 0, deck: 1, wall: 3, roof: 5 };
  if (plan)
    parts.sort((a, b) => (order[a.category] ?? 2) - (order[b.category] ?? 2));
  for (const part of parts) {
    const {
      category,
      position: [x, y],
      size: [, h],
    } = part;
    const corners = localCorners(part);
    const onCut =
      kind === "section" && Math.max(...corners.map((p) => p[1])) >= section;
    const cls = onCut ? "cut" : category;
    const base =
      part.shape === "gable" || part.shape === "triangle" ? y : y - h / 2;
    const top =
      part.shape === "gable" || part.shape === "triangle" ? y + h : y + h / 2;
    const bounds = corners.map((v) => v[0]);
    const left = Math.min(...bounds),
      right = Math.max(...bounds);
    let points = plan
      ? corners
      : [
          [left, base],
          [right, base],
          [right, top],
          [left, top],
        ];
    if (!plan && part.shape === "triangle")
      points = [
        [left, base],
        [right, base],
        [x, top],
      ];
    if (!plan && part.shape === "gable")
      points = [
        [left, base],
        [x, top],
        [right, base],
        [right - 0.14, base - 0.12],
        [x, top - 0.2],
        [left + 0.14, base - 0.12],
      ];
    const finish =
      kind === "materials" ? model.palette[part.material][0] : undefined;
    tags.push(polygon(points, cls, finish));
    if (plan && kind === "roof" && part.shape === "gable") {
      const depths = corners.map((p) => p[1]);
      tags.push(
        `<polyline class="ridge" points="${point(x, Math.min(...depths))} ${point(x, Math.max(...depths))}"/>`,
      );
    }
  }
  if (kind === "organization") {
    model.rooms.forEach((room, i) => {
      const [x, , z] = room.eye;
      const [cx, cy] = point(x, z).split(",");
      tags.push(
        `<circle cx="${cx}" cy="${cy}" r="12" class="pin"/><text x="${cx}" y="${Number(cy) + 4}" class="room">${i + 1}</text>`,
      );
    });
  }
  if (kind === "plan" && floor === 0)
    tags.push(
      `<polyline class="ridge" points="${point(-model.extent * 0.62, section)} ${point(model.extent * 0.62, section)}"/>`,
    );
  if (!plan)
    tags.push(
      `<polyline class="ridge" points="${point(-model.extent * 0.67, 0)} ${point(model.extent * 0.67, 0)}"/>`,
    );
  const title = {
    plan: floor === 0 ? "План первого этажа" : "План верхнего уровня",
    roof: "План кровли",
    section: "Разрез А–А",
    elevation: "Главный фасад",
    materials: "Схема отделки",
    organization: "Пространственная схема",
  }[kind];
  const legend =
    kind === "organization"
      ? model.rooms.map((room, i) => `${i + 1}  ${room.name}`).join("  /  ")
      : kind === "materials"
        ? "Цвета поверхностей соответствуют палитре в 3D-обзоре."
        : "Архитектурное предложение · размеры в метрах";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 500" role="img" aria-label="${names[model.slug]}, ${title}">
    <style>polygon{stroke:#6b6253;stroke-width:.65;fill:#e4ddd0;stroke-linejoin:round}.slab{fill:#e7e0d5}.wall{fill:#9d8c75;stroke-width:1.25}.roof{fill:#b9aa96}.glazing,.frame{fill:#b8c5c2}.furniture{fill:#f2ede3}.deck{fill:#d2bfab}.cut{fill:#423a30;stroke:#423a30;stroke-width:1.3}.ridge{fill:none;stroke:#65553e;stroke-dasharray:6 4}.pin{fill:#151513}.room{font:11px system-ui;fill:#fff;text-anchor:middle}.meta{font:13px system-ui;fill:#51473b}.heading{font:25px Georgia;fill:#151513}</style>
    <rect width="1000" height="500" fill="#f4f1ea"/>
    <path d="M28 99H972M28 424H972" stroke="#c8bcab"/>
    <text class="heading" x="29" y="54">${names[model.slug]}</text><text class="meta" x="29" y="78">${title}</text>
    <g>${tags.join("")}</g>
    <text class="meta" x="29" y="459">${legend}</text>
    <path d="M830 460v-6h${5 * scale}v6m-${2 * scale} -6v6" stroke="#4b4337" fill="none"/>
    <text class="meta" x="830" y="479">0</text><text class="meta" x="${830 + 5 * scale - 11}" y="479">5 м</text>
  </svg>`;
}

for (const file of await readdir("public/architecture")) {
  const model = JSON.parse(
    await readFile(`public/architecture/${file}`, "utf8"),
  );
  const dir = `public/drawings/${model.slug}`;
  await mkdir(dir, { recursive: true });
  const levels = model.parts.some((part) => part.level === 1) ? [0, 1] : [0];
  for (const level of levels)
    await writeFile(`${dir}/plan-${level}.svg`, drawing(model, "plan", level));
  for (const kind of [
    "roof",
    "section",
    "elevation",
    "materials",
    "organization",
  ]) {
    await writeFile(`${dir}/${kind}.svg`, drawing(model, kind, 0));
  }
}
