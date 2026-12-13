import test from 'node:test';
import assert from 'node:assert';

interface FakeEvent extends DictationEvent {
  stopped: boolean;
}

const setup = (
  options: {
    settleMs?: number | (() => number);
    keepText?: () => boolean;
    holdsInputType?: (inputType: string) => boolean;
  } = {},
) => {
  const textarea = { value: '' };
  const listeners = new Map<string, DictationHandler[]>();
  const root = {
    addEventListener: (type: string, handler: DictationHandler) =>
      listeners.set(type, [...(listeners.get(type) || []), handler]),
  };
  let timer: (() => void) | null = null;
  const delays: number[] = [];
  const sent: string[] = [];
  const logs: string[] = [];
  Dictation.create({
    root,
    textarea,
    send: (text) => sent.push(text),
    ...options,
    setTimer: (fn: () => void, ms?: number) => {
      timer = fn;
      delays.push(ms ?? -1);
      return 1;
    },
    clearTimer: () => (timer = null),
    log: (...args: unknown[]) => logs.push(args.join(' ')),
  });
  const dispatch = (type: string, extra: Partial<FakeEvent> = {}) => {
    const event: FakeEvent = {
      type,
      target: textarea,
      stopped: false,
      stopImmediatePropagation() {
        this.stopped = true;
      },
      ...extra,
    };
    (listeners.get(type) || []).forEach((handler) => handler(event));
    return event;
  };
  const dictate = (value: string, inputType = 'insertText') => {
    const event = dispatch('beforeinput', { inputType });
    if (!event.stopped) return event;
    textarea.value = value;
    dispatch('input', { inputType });
    return event;
  };
  return { textarea, dispatch, dictate, sent, logs, delays, settle: () => timer && timer(), pending: () => timer !== null };
};

test('revisions of dictated text are held and only the final text is sent', () => {
  const { dictate, settle, sent } = setup();
  dictate('list');
  dictate('list the', 'insertReplacementText');
  dictate('list the files', 'insertReplacementText');
  assert.deepStrictEqual(sent, []);
  settle();
  assert.deepStrictEqual(sent, ['list the files']);
});

test('dictated events are hidden from the terminal', () => {
  const { dictate, dispatch } = setup();
  assert.strictEqual(dictate('hello').stopped, true);
  assert.strictEqual(dispatch('input', { inputType: 'insertText' }).stopped, true);
  assert.strictEqual(dispatch('compositionend').stopped, true);
});

test('typed characters pass through untouched', () => {
  const { dispatch, sent, pending } = setup();
  dispatch('keydown');
  assert.strictEqual(dispatch('beforeinput', { inputType: 'insertText' }).stopped, false);
  assert.strictEqual(dispatch('input', { inputType: 'insertText' }).stopped, false);
  dispatch('keyup');
  assert.strictEqual(pending(), false);
  assert.deepStrictEqual(sent, []);
});

test('a composition that begins without a keystroke is held', () => {
  const { dispatch } = setup();
  assert.strictEqual(dispatch('compositionstart').stopped, true);
});

test('a composition that follows a keystroke passes through', () => {
  const { dispatch } = setup();
  dispatch('keydown');
  assert.strictEqual(dispatch('compositionstart').stopped, false);
});

test('a key press sends the held text before the key is handled', () => {
  const { dictate, dispatch, sent, textarea } = setup();
  dictate('echo hi');
  dispatch('keydown');
  assert.deepStrictEqual(sent, ['echo hi']);
  assert.strictEqual(textarea.value, '');
});

test('the text field is cleared once the text is sent', () => {
  const { dictate, settle, textarea } = setup();
  dictate('pwd');
  settle();
  assert.strictEqual(textarea.value, '');
});

test('text that was already in the field is not sent again', () => {
  const { textarea, dictate, settle, sent } = setup();
  textarea.value = 'old';
  dictate('old new');
  settle();
  assert.deepStrictEqual(sent, [' new']);
});

test('dictation after a settled phrase starts a new phrase', () => {
  const { dictate, settle, sent } = setup();
  dictate('one');
  settle();
  dictate('two');
  settle();
  assert.deepStrictEqual(sent, ['one', 'two']);
});

test('nothing is sent when the held text ends up empty', () => {
  const { dictate, settle, sent } = setup();
  dictate('oops');
  dictate('', 'insertReplacementText');
  settle();
  assert.deepStrictEqual(sent, []);
});

test('events from other elements are ignored', () => {
  const { dispatch, pending } = setup();
  dispatch('beforeinput', { inputType: 'insertText', target: {} });
  assert.strictEqual(pending(), false);
});

test('logs never include the dictated text', () => {
  const { dictate, settle, logs } = setup();
  dictate('secret');
  settle();
  assert.ok(logs.length > 0);
  assert.ok(logs.every((line) => !line.includes('secret')));
});

test('a settle delay given as a function is read each time input is held', () => {
  let delay = 150;
  const { dictate, delays } = setup({ settleMs: () => delay });
  dictate('a');
  assert.strictEqual(delays.at(-1), 150);
  delay = 1000;
  dictate('ab', 'insertReplacementText');
  assert.strictEqual(delays.at(-1), 1000);
});

test('the text stays in the textarea after settling when it is kept', () => {
  const { dictate, settle, sent, textarea } = setup({ keepText: () => true });
  dictate('hello');
  settle();
  assert.deepStrictEqual(sent, ['hello']);
  assert.strictEqual(textarea.value, 'hello');
});

test('the text is cleared after settling by default', () => {
  const { dictate, settle, textarea } = setup();
  dictate('hello');
  settle();
  assert.strictEqual(textarea.value, '');
});

test('a revision after settling replaces the kept text instead of repeating it', () => {
  const { dictate, settle, sent } = setup({ keepText: () => true });
  dictate('hello');
  settle();
  dictate('hello world', 'insertReplacementText');
  settle();
  dictate('Hello world', 'insertReplacementText');
  settle();
  assert.deepStrictEqual(sent, ['hello', ' world', '\x7f'.repeat(11) + 'Hello world']);
});

test('input types the caller does not want held pass through to the terminal', () => {
  const { dictate, sent, pending } = setup({ holdsInputType: (inputType) => inputType === 'insertCompositionText' });
  const replacement = dictate('hello', 'insertReplacementText');
  assert.strictEqual(replacement.stopped, false);
  assert.strictEqual(pending(), false);
  assert.deepStrictEqual(sent, []);
});

test('composition input is still held when other input types pass through', () => {
  const { dictate, settle, sent } = setup({
    holdsInputType: (inputType) => inputType === 'insertCompositionText',
    keepText: () => true,
  });
  dictate('ni', 'insertCompositionText');
  dictate('nihao', 'insertCompositionText');
  assert.deepStrictEqual(sent, []);
  settle();
  assert.deepStrictEqual(sent, ['nihao']);
});

test('isCompositionInput recognises composition input types only', () => {
  assert.strictEqual(Dictation.isCompositionInput('insertCompositionText'), true);
  assert.strictEqual(Dictation.isCompositionInput('insertFromComposition'), true);
  assert.strictEqual(Dictation.isCompositionInput('insertReplacementText'), false);
  assert.strictEqual(Dictation.isCompositionInput('insertText'), false);
});

test('a replacement of the held text sends deletes before the new text', () => {
  const { textarea, dictate, settle, sent } = setup();
  textarea.value = 'teh ';
  dictate('the ', 'insertReplacementText');
  settle();
  assert.deepStrictEqual(sent, ['\x7f\x7f\x7fhe ']);
});
