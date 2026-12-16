import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { lessonFrontmatter } from './lib/schemas';

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  lessons: defineCollection({
    loader: glob({ base: './src/content/lessons', pattern: '**/*.mdx' }),
    schema: lessonFrontmatter,
  }),
};
