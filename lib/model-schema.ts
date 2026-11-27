import * as z from "zod/mini";
import type { Model } from "./architecture";

const vector = z.tuple([z.number(), z.number(), z.number()]);

const modelSchema = z.object({
  slug: z.string(),
  scene: z.string(),
  height: z.number().check(z.positive()),
  extent: z.number().check(z.positive()),
  section: z.number(),
  parts: z
    .array(
      z.object({
        shape: z.enum([
          "box",
          "cylinder",
          "cone",
          "organic",
          "gable",
          "triangle",
        ]),
        material: z.string(),
        position: vector,
        size: vector,
        level: z.number(),
        category: z.string(),
        rotation: z.number(),
      }),
    )
    .check(z.minLength(1)),
  hotspots: z.array(
    z.object({
      name: z.string(),
      material: z.string(),
      position: vector,
      detail: z.string(),
      level: z.number(),
      roof: z.optional(z.boolean()),
    }),
  ),
  rooms: z
    .array(
      z.object({
        name: z.string(),
        eye: vector,
        target: vector,
      }),
    )
    .check(z.minLength(1)),
  palette: z.record(z.string(), z.tuple([z.string(), z.number()])),
});

export function parseModel(data: unknown, slug: string): Model {
  const model = modelSchema.parse(data);
  if (model.slug !== slug) throw new Error("Unexpected model");
  return model;
}
