import { mkdir, readdir, readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import sharp from "sharp";

const { values } = parseArgs({
  options: {
    masters: { type: "string" },
    "textures-only": { type: "boolean" },
  },
});

const materialColors = {
  oak: "#9b7149",
  ash: "#c6ae86",
  larch: "#49352a",
  travertine: "#b8a993",
  stone: "#6e6b60",
  concrete: "#a09d91",
  glass: "#85a4a4",
  linen: "#c7bba5",
  metal: "#2b2925",
};

function noise(x, y) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function smoothNoise(x, y) {
  const ix = Math.floor(x),
    iy = Math.floor(y);
  const u = x - ix,
    v = y - iy;
  const a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  const first = noise(ix, iy) * (1 - a) + noise(ix + 1, iy) * a;
  const second = noise(ix, iy + 1) * (1 - a) + noise(ix + 1, iy + 1) * a;
  return first * (1 - b) + second * b;
}

await mkdir("public/images/materials", { recursive: true });
for (const [id, hex] of Object.entries(materialColors)) {
  const color = hex
    .slice(1)
    .match(/../g)
    .map((value) => Number.parseInt(value, 16));
  const size = 512;
  const data = Buffer.alloc(size * size * 3);
  const bump = Buffer.alloc(size * size);
  const wood = ["oak", "ash", "larch"].includes(id);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = noise(x, y) - 0.5;
      const broad = (smoothNoise(x / 32, y / 38) - 0.5) * 0.19;
      let detail =
        broad + (smoothNoise(x / 6, y / 7) - 0.5) * 0.11 + grain * 0.11;
      if (wood) {
        const rings = Math.sin(x * 0.16 + smoothNoise(x / 62, y / 145) * 13);
        detail =
          rings * 0.1 +
          (smoothNoise(x / 3, y / 74) - 0.5) * 0.23 +
          grain * 0.045;
      }
      if (id === "linen")
        detail =
          (Math.sin((x * Math.PI) / 2.5) + Math.cos((y * Math.PI) / 2.7)) *
            0.09 +
          grain * 0.13;
      if (id === "travertine")
        detail =
          detail * 0.5 +
          Math.sin(y * 0.15 + smoothNoise(x / 79, y / 24) * 5) * 0.083 -
          (grain > 0.42 ? 0.15 : 0);
      if (id === "glass")
        detail = 0.19 * Math.cos((x + y * 0.565) * 0.013) + broad * 0.16;
      if (id === "metal")
        detail = broad * 0.5 + Math.sin(y * 2.43) * 0.032 + grain * 0.045;
      const index = y * size + x;
      bump[index] = Math.max(0, Math.min(255, Math.round(128 + detail * 410)));
      for (let c = 0; c < 3; c++)
        data[index * 3 + c] = Math.min(
          255,
          color[c] * (1 + detail) + (id === "metal" ? 13 : 0),
        );
    }
  }
  await sharp(data, { raw: { width: size, height: size, channels: 3 } })
    .webp({ quality: 84 })
    .toFile(`public/images/materials/${id}.webp`);
  await sharp(bump, { raw: { width: size, height: size, channels: 1 } })
    .resize(384)
    .webp({ quality: 82 })
    .toFile(`public/images/materials/${id}-bump.webp`);
}

const folder = values.masters ?? ".private/renders";
const available = values["textures-only"]
  ? []
  : values.masters
    ? await readdir(folder)
    : await readdir(folder).catch(() => []);
for (const project of available) {
  const destination = `public/images/${project}`;
  await mkdir(destination, { recursive: true });
  for (const file of await readdir(`${folder}/${project}`)) {
    if (!file.endsWith(".png")) continue;
    const path = `${folder}/${project}/${file}`;
    const source = await readFile(path);
    const name = file.slice(0, -4);
    // Blender's Z-up conversion mirrors raw layouts. Photo masters already match the site views.
    const plate = () => (values.masters ? sharp(source) : sharp(source).flop());
    if (name === "portrait") {
      await plate()
        .avif({ quality: 56, effort: 4 })
        .toFile(`${destination}/portrait.avif`);
      await plate()
        .webp({ quality: 85 })
        .toFile(`${destination}/portrait.webp`);
      continue;
    }
    await plate()
      .resize(1440, name === "01" ? 810 : 960, { fit: "cover" })
      .webp({ quality: 86 })
      .toFile(`${destination}/${name}-large.webp`);
    await plate()
      .resize(720, name === "01" ? 405 : 480, { fit: "cover" })
      .webp({ quality: 82 })
      .toFile(`${destination}/${name}-small.webp`);
    if (name === "01") {
      await plate()
        .resize(1200, 630, { position: "centre" })
        .jpeg({ quality: 86, mozjpeg: true })
        .toFile(`${destination}/share.jpg`);
      await plate()
        .resize(1440, 810, { fit: "cover" })
        .avif({ quality: 56, effort: 4 })
        .toFile(`${destination}/01-large.avif`);
      await plate()
        .resize(720, 405, { fit: "cover" })
        .avif({ quality: 53, effort: 4 })
        .toFile(`${destination}/01-small.avif`);
    }
  }
}
