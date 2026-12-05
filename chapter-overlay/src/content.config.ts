import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/data/blog" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDatetime: z.coerce.date(),
    modDatetime: z.coerce.date().nullish(),
    draft: z.boolean().default(false),
    heroImage: z.string().optional(),
    tags: z.array(z.string()).default([]),
  }).transform(data => ({
    ...data, pubDate: data.pubDatetime, updatedDate: data.modDatetime ?? undefined,
    isDraft: data.draft, category: data.tags.includes("learning-daily") ? "研究日报" : "技术文章",
  })),
});
export const collections = { blog };
