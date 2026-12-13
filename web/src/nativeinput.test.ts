import test from 'node:test';
import assert from 'node:assert';

interface FakeEvent extends NativeInputEvent {
  stopped: boolean;
}

const setup = (options: { active?: () => boolean } = {}) => {
  const textarea = { value: '' };
  const listeners = new Map<string, NativeInputHandler[]>();
  const root: NativeInputRoot = {
    addEventListener: (type, handler) => listeners.set(type, [...(listeners.get(type) ?? []), handler]),
  };
  const sent: string[] = [];
  const warnings: unknown[][] = [];
  const input = NativeInput.create({
    root,
    textarea,
    active: options.active ?? (() => true),
    send: (text) => sent.push(text),
    log: (...args) => warnings.push(args),
  });
  const fire = (type: string, extra: Partial<NativeInputEvent> = {}, target: unknown = textarea): FakeEvent => {
    const event: FakeEvent = {
      type,
      target,
      stopped: false,
      stopImmediatePropagation: () => (event.stopped = true),
      ...extra,
    };
    listeners.get(type)?.forEach((handler) => handler(event));
    return event;
  };
  const type = (next: string, extra: Partial<NativeInputEvent> = {}) => {
    fire('beforeinput');
    textarea.value = next;
    return fire('input', extra);
  };
  return { textarea, input, sent, warnings, fire, type };
};

const key = (name: string, extra: Partial<NativeKeyEvent> = {}): NativeKeyEvent => ({
  type: 'keydown',
  key: name,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  ...extra,
});

test('a plain character is left to the browser so that it is inserted natively', () => {
  const { input } = setup();
  assert.strictEqual(input.terminalHandles(key('h')), false);
  assert.strictEqual(input.terminalHandles(key('H')), false);
  assert.strictEqual(input.terminalHandles(key(' ')), false);
});

test('control, alt and meta combinations stay with the terminal and clear the text', () => {
  for (const extra of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
    const { input, textarea } = setup();
    textarea.value = 'ls';
    assert.strictEqual(input.terminalHandles(key('c', extra)), true);
    assert.strictEqual(textarea.value, '');
  }
});

test('enter, tab, escape and arrows stay with the terminal and clear the text', () => {
  for (const name of ['Enter', 'Tab', 'Escape', 'ArrowUp']) {
    const { input, textarea } = setup();
    textarea.value = 'ls';
    assert.strictEqual(input.terminalHandles(key(name)), true, name);
    assert.strictEqual(textarea.value, '', name);
  }
});

test('modifier keys alone keep the text', () => {
  const { input, textarea } = setup();
  textarea.value = 'ls';
  assert.strictEqual(input.terminalHandles(key('Shift')), true);
  assert.strictEqual(textarea.value, 'ls');
});

test('backspace is native while there is text and goes to the terminal when there is none', () => {
  const { input, textarea } = setup();
  textarea.value = 'ls';
  assert.strictEqual(input.terminalHandles(key('Backspace')), false);
  textarea.value = '';
  assert.strictEqual(input.terminalHandles(key('Backspace')), true);
});

test('events other than keydown go to the terminal', () => {
  const { input } = setup();
  assert.strictEqual(input.terminalHandles(key('h', { type: 'keyup' })), true);
  assert.strictEqual(input.terminalHandles(key('h', { type: 'keypress' })), true);
});

test('everything goes to the terminal while inactive', () => {
  const { input, textarea, type, fire } = setup({ active: () => false });
  textarea.value = 'ls';
  assert.strictEqual(input.terminalHandles(key('h')), true);
  assert.strictEqual(input.terminalHandles(key('Backspace')), true);
  assert.strictEqual(textarea.value, 'ls');
  assert.strictEqual(fire('keypress').stopped, false);
  assert.strictEqual(type('lsx').stopped, false);
});

test('keypress is hidden from the terminal so that the character is not sent twice', () => {
  const { fire } = setup();
  assert.strictEqual(fire('keypress').stopped, true);
});

test('an inserted character is sent once and hidden from the terminal', () => {
  const { type, sent } = setup();
  const event = type('h', { data: 'h' });
  assert.deepStrictEqual(sent, ['h']);
  assert.strictEqual(event.stopped, true);
});

test('each insertion sends only what changed', () => {
  const { type, sent } = setup();
  type('h');
  type('he');
  type('hel');
  assert.deepStrictEqual(sent, ['h', 'e', 'l']);
});

test('a native deletion sends a delete', () => {
  const { type, sent } = setup();
  type('hel');
  sent.length = 0;
  type('he');
  assert.deepStrictEqual(sent, ['\x7f']);
});

test('an autocorrection replaces the word with deletes and the corrected text', () => {
  const { type, sent } = setup();
  type('teh ');
  sent.length = 0;
  type('the ');
  assert.deepStrictEqual(sent, ['\x7f\x7f\x7fhe ']);
});

test('an input event whose text did not change sends nothing', () => {
  const { type, sent } = setup();
  type('');
  assert.deepStrictEqual(sent, []);
});

test('composition input is left to the terminal', () => {
  const { type, sent } = setup();
  const event = type('ni', { isComposing: true });
  assert.strictEqual(event.stopped, false);
  assert.deepStrictEqual(sent, []);
});

test('input without beforeinput sends its data and warns', () => {
  const { textarea, fire, sent, warnings } = setup();
  textarea.value = 'h';
  const event = fire('input', { data: 'h' });
  assert.deepStrictEqual(sent, ['h']);
  assert.strictEqual(event.stopped, true);
  assert.strictEqual(warnings.length, 1);
});

test('events of other elements are ignored', () => {
  const { fire, sent } = setup();
  const other = {};
  assert.strictEqual(fire('keypress', {}, other).stopped, false);
  fire('beforeinput', {}, other);
  assert.strictEqual(fire('input', { data: 'x' }, other).stopped, false);
  assert.deepStrictEqual(sent, []);
});
