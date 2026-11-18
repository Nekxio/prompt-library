import assert from 'node:assert/strict';
import test from 'node:test';
import { describeSkillLink } from '../src/lib/skill-links.ts';

test('skills.sh uses the catalogued slug for the installation command', () => {
  assert.deepEqual(
    describeSkillLink(
      'Review writing',
      'https://www.skills.sh/owner/repo/review-writing/',
    ),
    {
      site: 'skills.sh',
      command:
        'npx skills add https://github.com/owner/repo --skill review-writing',
    },
  );
});

test('GitHub skill links preserve the referenced directory', () => {
  assert.deepEqual(
    describeSkillLink(
      'review',
      'https://github.com/owner/repo/blob/v1.2/skills/review/SKILL.md?plain=1#L1',
    ),
    {
      site: 'GitHub',
      command:
        'npx skills add https://github.com/owner/repo/tree/v1.2/skills/review --skill review',
    },
  );
  assert.deepEqual(
    describeSkillLink('review', 'https://github.com/owner/repo#readme'),
    {
      site: 'GitHub',
      command: 'npx skills add https://github.com/owner/repo --skill review',
    },
  );
});

test('other documentation links remain available without a guessed command', () => {
  assert.deepEqual(
    describeSkillLink('review', 'https://example.com/review'),
    {},
  );
  assert.deepEqual(
    describeSkillLink('review', 'https://github.com/owner/repo/issues/12'),
    { site: 'GitHub' },
  );
  assert.deepEqual(
    describeSkillLink('review; other-program', 'https://github.com/owner/repo'),
    { site: 'GitHub' },
  );
  assert.deepEqual(
    describeSkillLink(
      'review',
      'https://skills.sh/owner/repo/review%3Bother-program',
    ),
    { site: 'skills.sh' },
  );
});
