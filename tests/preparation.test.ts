import assert from 'node:assert/strict';
import test from 'node:test';
import { copyPreparedPrompt, promptDraft } from '../src/lib/preparation.ts';
import { parseTemplate, renderTemplate } from '../src/lib/template.ts';

const template = parseTemplate('{{subject}}\n{{format}}\n{{subject}}\n', {
  format: { choices: ['Phrase', 'Liste'] },
});

const memoryTab = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
};

test('copying a hand-edited preview preserves every character without interpreting it as a template', async () => {
  const edited = '  Nouvelle consigne\n\n{{destinataire}} <exemple>  \n';
  const writes: string[] = [];
  const result = await copyPreparedPrompt(edited, async (text) => {
    writes.push(text);
  });
  assert.deepEqual(writes, [edited]);
  assert.deepEqual(result, { state: 'copied' });
});

test('an incomplete prompt can be copied with labeled completion markers', async () => {
  const attempts: string[] = [];
  const result = await copyPreparedPrompt(
    renderTemplate(template, { subject: ' \n', format: 'A different choice' })
      .text,
    async (text) => {
      attempts.push(text);
    },
  );
  assert.deepEqual(result, { state: 'copied' });
  assert.deepEqual(attempts, [
    'Subject\n[À compléter]\nFormat\n[À compléter]\nSubject\n[À compléter]\n',
  ]);
});

test('copying writes the entire literal text and waits for clipboard confirmation', async () => {
  let finishWrite!: () => void;
  let confirmed = false;
  let written = '';
  const subject = ' {{format}}\n<b>source</b> ';
  const pending = copyPreparedPrompt(
    renderTemplate(template, { subject, format: 'Liste' }).text,
    (text) => {
      written = text;
      return new Promise<void>((resolve) => {
        finishWrite = resolve;
      });
    },
  ).then((result) => {
    confirmed = true;
    return result;
  });
  await Promise.resolve();
  assert.equal(confirmed, false);
  assert.equal(written, `${subject}\nListe\n${subject}\n`);
  finishWrite();
  assert.deepEqual(await pending, { state: 'copied' });
});

test('the manual-copy fallback works with an unavailable or denied clipboard', async () => {
  const text = 'Résumé\n\n## Étapes\n';
  const denied = async () => {
    throw new Error('Permission denied');
  };
  for (const write of [undefined, denied]) {
    assert.deepEqual(await copyPreparedPrompt(text, write), {
      state: 'manual',
    });
  }
  let written = '';
  const result = await copyPreparedPrompt(text, async (value) => {
    written = value;
  });
  assert.deepEqual(result, { state: 'copied' });
  assert.equal(written, text);
});

test('an optional checkbox never blocks copying and changes the exact copied text', async () => {
  const optional = parseTemplate('Request.{{details}}\n', {
    details: { checkedText: '\n\n## Details\nInclude {{literal}}.' },
  });
  const attempts: string[] = [];
  for (const details of [false, true]) {
    const result = await copyPreparedPrompt(
      renderTemplate(optional, { details }).text,
      async (text) => {
        attempts.push(text);
      },
    );
    assert.deepEqual(result, { state: 'copied' });
  }
  assert.deepEqual(attempts, [
    'Request.\n',
    'Request.\n\n## Details\nInclude {{literal}}.\n',
  ]);
});

test('reload restores the same prompt in this tab while other prompts, tabs and revisions start empty', () => {
  const tab = memoryTab();
  const open = (id = 'p-1', version = 'v1', storage = tab) =>
    promptDraft(id, version, template.fields, () => storage);
  const answers = {
    subject: '  première ligne\nseconde ligne  ',
    format: 'Liste',
  };
  open().write(answers);
  assert.deepEqual(open().read().values, answers);
  assert.deepEqual(open('p-2').read().values, {});
  const otherAnswers = { subject: 'Une autre réunion fictive' };
  open('p-2').write(otherAnswers);
  assert.deepEqual(open('p-1', 'v1', memoryTab()).read().values, {});
  assert.deepEqual(open('p-1', 'v2').read(), {
    values: {},
    removalFailed: false,
  });
  assert.deepEqual(open().read().values, {});
  assert.deepEqual(open('p-2').read().values, otherAnswers);
});

test('a stale draft can be removed after storage initially refuses deletion', () => {
  const tab = memoryTab();
  const old = promptDraft('p-1', 'v1', template.fields, () => tab);
  old.write({ subject: 'Réunion fictive' });
  const current = promptDraft('p-1', 'v2', template.fields, () => ({
    ...tab,
    removeItem: () => {
      throw new Error('Access denied');
    },
  }));
  assert.deepEqual(current.read(), { values: {}, removalFailed: true });
  assert.deepEqual(old.read().values, { subject: 'Réunion fictive' });
  assert.equal(old.clear(), true);
  assert.equal(tab.getItem('prompt-library:draft:p-1'), null);
});

test('blocked storage and storage quota failure leave inputs and copying usable', async () => {
  const blocked = (): never => {
    throw new Error('Access denied');
  };
  const answers = { subject: 'Mes notes', format: 'Liste' };
  for (const getStorage of [
    blocked,
    () => ({ getItem: blocked, setItem: blocked, removeItem: blocked }),
  ]) {
    const draft = promptDraft('p-1', 'v1', template.fields, getStorage);
    assert.deepEqual(draft.read().values, {});
    assert.equal(draft.write(answers), false);
    assert.equal(draft.clear(), false);
    assert.deepEqual(
      await copyPreparedPrompt(
        renderTemplate(template, answers).text,
        async () => {},
      ),
      { state: 'copied' },
    );
  }
});
