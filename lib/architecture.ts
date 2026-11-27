export type Vector = [number, number, number];
export type Shape =
  "box" | "cylinder" | "cone" | "organic" | "gable" | "triangle";
export type Part = {
  shape: Shape;
  material: string;
  position: Vector;
  size: Vector;
  level: number;
  category: string;
  rotation: number;
};
export type Model = {
  slug: string;
  scene: string;
  height: number;
  extent: number;
  section: number;
  parts: Part[];
  hotspots: {
    name: string;
    material: string;
    position: Vector;
    detail: string;
    level: number;
    roof?: boolean;
  }[];
  rooms: { name: string; eye: Vector; target: Vector }[];
  palette: Record<string, [string, number]>;
};
export const modes = [
  "Exterior",
  "Interior",
  "Floor View",
  "Section View",
  "Exploded View",
  "Wireframe",
  "Material View",
] as const;
export const angles = [
  "Perspective",
  "Front",
  "Rear",
  "Left",
  "Right",
  "Top",
  "Isometric",
  "Interior",
] as const;
export type Mode = (typeof modes)[number];
export type Angle = (typeof angles)[number];
export const times = [
  "Morning",
  "Daylight",
  "Golden Hour",
  "Evening",
  "Night",
] as const;
export type Time = (typeof times)[number];

export const modeLabels: Record<Mode, string> = {
  Exterior: "Экстерьер",
  Interior: "Интерьер",
  "Floor View": "По этажам",
  "Section View": "Разрез",
  "Exploded View": "Разнесённый вид",
  Wireframe: "Каркас",
  "Material View": "Материалы",
};
export const angleLabels: Record<Angle, string> = {
  Perspective: "Перспектива",
  Front: "Спереди",
  Rear: "Сзади",
  Left: "Слева",
  Right: "Справа",
  Top: "Сверху",
  Isometric: "Изометрия",
  Interior: "Изнутри",
};
export const timeLabels: Record<Time, string> = {
  Morning: "Утро",
  Daylight: "День",
  "Golden Hour": "Перед закатом",
  Evening: "Вечер",
  Night: "Ночь",
};

export type CameraArrow = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";

export type Settings = {
  mode: Mode;
  angle: Angle;
  time: Time;
  floor: number;
  room: number;
  roof: boolean;
  pins: boolean;
  material: string;
  cut: number;
  reset: number;
};

export const defaults: Settings = {
  mode: "Exterior",
  angle: "Perspective",
  time: "Daylight",
  floor: 0,
  room: 0,
  roof: true,
  pins: true,
  material: "",
  cut: 0,
  reset: 0,
};

export const daylight = {
  Morning: {
    sky: "#e5dcc5",
    ground: "#827961",
    color: "#ffe2bb",
    sun: [18, 10, -9],
    power: 2.2,
    ambient: 1.14,
    lamps: 0.2,
  },
  Daylight: {
    sky: "#dbded7",
    ground: "#797663",
    color: "#fff1db",
    sun: [-12, 22, 14],
    power: 2.4,
    ambient: 1.25,
    lamps: 0.1,
  },
  "Golden Hour": {
    sky: "#e4c4a1",
    ground: "#947b62",
    color: "#ffba72",
    sun: [17, 7, 13],
    power: 2.8,
    ambient: 0.81,
    lamps: 0.5,
  },
  Evening: {
    sky: "#7c8494",
    ground: "#5e534f",
    color: "#b2c5ff",
    sun: [-13, 5, 10],
    power: 0.78,
    ambient: 0.62,
    lamps: 3.1,
  },
  Night: {
    sky: "#2b3547",
    ground: "#383044",
    color: "#688cdd",
    sun: [4, 12, -14],
    power: 0.46,
    ambient: 0.45,
    lamps: 5.4,
  },
} satisfies Record<
  Time,
  {
    sky: string;
    ground: string;
    color: string;
    sun: Vector;
    power: number;
    ambient: number;
    lamps: number;
  }
>;
