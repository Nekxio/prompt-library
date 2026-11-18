import { defineCollection } from 'astro:content';
import { promptMetadataSchema } from './lib/prompt-metadata';
import { promptLoader } from './lib/prompt-source';

const prompts = defineCollection({
  loader: promptLoader,
  schema: promptMetadataSchema,
});

export const collections = { prompts };
