import test from 'node:test';
import assert from 'node:assert';

const KEY = 'itty.predictive';

const fakeTextarea = () => {
  const attributes = new Map<string, string>();
  return { attributes, setAttribute: (name: string, value: string) => void attributes.set(name, value) };
};

const fakeStorage = (initial: Record<string, string> = {}): KeyValueStorage & { values: Map<string, string> } => {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
  };
};

test('predictive text defaults to on', () => {
  const textarea = fakeTextarea();
  const predictive = PredictiveText.create({ textarea, storage: fakeStorage(), key: KEY });
  assert.strictEqual(predictive.enabled(), true);
  assert.strictEqual(textarea.attributes.get('autocorrect'), 'on');
  assert.strictEqual(textarea.attributes.get('spellcheck'), 'true');
});

test('toggle turns predictive text off and persists it', () => {
  const textarea = fakeTextarea();
  const storage = fakeStorage();
  const changes: boolean[] = [];
  const predictive = PredictiveText.create({ textarea, storage, key: KEY, onChange: (value) => changes.push(value) });
  predictive.toggle();
  assert.strictEqual(predictive.enabled(), false);
  assert.strictEqual(textarea.attributes.get('autocorrect'), 'off');
  assert.strictEqual(textarea.attributes.get('spellcheck'), 'false');
  assert.strictEqual(storage.values.get(KEY), 'off');
  assert.deepStrictEqual(changes, [false]);
});

test('toggle twice turns predictive text back on', () => {
  const textarea = fakeTextarea();
  const storage = fakeStorage();
  const predictive = PredictiveText.create({ textarea, storage, key: KEY });
  predictive.toggle();
  predictive.toggle();
  assert.strictEqual(predictive.enabled(), true);
  assert.strictEqual(textarea.attributes.get('autocorrect'), 'on');
  assert.strictEqual(storage.values.get(KEY), 'on');
});

test('a stored off setting is restored on creation', () => {
  const textarea = fakeTextarea();
  const predictive = PredictiveText.create({ textarea, storage: fakeStorage({ [KEY]: 'off' }), key: KEY });
  assert.strictEqual(predictive.enabled(), false);
  assert.strictEqual(textarea.attributes.get('autocorrect'), 'off');
});

test('an unreadable or unwritable storage falls back to on and still toggles', () => {
  const textarea = fakeTextarea();
  const broken: KeyValueStorage = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {
      throw new Error('denied');
    },
  };
  const predictive = PredictiveText.create({ textarea, storage: broken, key: KEY });
  assert.strictEqual(predictive.enabled(), true);
  predictive.toggle();
  assert.strictEqual(predictive.enabled(), false);
  assert.strictEqual(textarea.attributes.get('autocorrect'), 'off');
});
