import { z } from 'astro/zod';
import { agents, categories } from './taxonomy.ts';

export const promptIdentifierSchema = z
  .string()
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
const text = z.string().trim().min(1);
const field = z.strictObject({
  label: text.optional(),
  help: text.optional(),
  choices: z.array(z.string()).optional(),
  choiceLabels: z.record(z.string(), text).optional(),
  emptyChoiceLabel: text.optional(),
  commandTabs: z.literal(true).optional(),
  optionalPrefix: z.string().optional(),
  repeatable: z.literal(true).optional(),
  checkedText: z.string().optional(),
});
const publicHttpsUrl = text.refine((value) => {
  if (!/^https:\/\//i.test(value)) return false;
  const url = URL.parse(value);
  return (
    url !== null &&
    !url.username &&
    !url.password &&
    z.regexes.domain.test(url.hostname) &&
    !/\.(?:example|home\.arpa|internal|invalid|local|localhost|test)$/i.test(
      url.hostname,
    )
  );
}, 'Expected a public HTTPS URL');
const skill = z.strictObject({
  name: text,
  when: text,
  url: publicHttpsUrl.optional(),
  includeInPrompt: z.boolean().optional(),
  installation: z
    .strictObject({
      command: text.refine(
        (value) => !/[\r\n]/.test(value),
        'Expected one terminal command',
      ),
      steps: z.array(text).min(1),
    })
    .optional(),
});
const modelRecommendation = z.strictObject({ model: text, effort: text });

export const promptMetadataSchema = z.strictObject({
  id: promptIdentifierSchema,
  slug: promptIdentifierSchema,
  title: text,
  description: text,
  category: z.enum(categories.map(({ id }) => id)),
  agents: z
    .array(z.enum(agents.map(({ id }) => id)))
    .min(1)
    .refine(
      (values) => new Set(values).size === values.length,
      'Duplicate compatible agent',
    ),
  fields: z.record(z.string(), field).optional(),
  aliases: z.array(text).optional(),
  example: z.strictObject({ input: text, output: text }).optional(),
  skills: z.array(skill).optional(),
  recommendedModels: z
    .strictObject({
      gpt: modelRecommendation.optional(),
      claude: modelRecommendation.optional(),
    })
    .optional(),
});
