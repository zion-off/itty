interface NativeInputEvent {
  type: string;
  target: unknown;
  data?: string | null;
  isComposing?: boolean;
  stopImmediatePropagation(): void;
}

interface NativeKeyEvent {
  type: string;
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}

type NativeInputHandler = (event: NativeInputEvent) => void;

interface NativeInputRoot {
  addEventListener(type: string, handler: NativeInputHandler, capture: boolean): void;
}

interface NativeInputTextarea {
  value: string;
}

interface NativeInputOptions {
  root: NativeInputRoot;
  textarea: NativeInputTextarea;
  active: () => boolean;
  send: (text: string) => void;
  log?: (...args: unknown[]) => void;
}

interface NativeInputInstance {
  terminalHandles(event: NativeKeyEvent): boolean;
}

const NativeInput = (() => {
  const CAPTURE = true;
  const BACKSPACE = 'Backspace';
  const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']);

  const isPlainCharacter = (event: NativeKeyEvent) =>
    event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey;

  const create = ({ root, textarea, active, send, log = console.warn }: NativeInputOptions): NativeInputInstance => {
    let before: string | null = null;

    const forTextarea = (handler: NativeInputHandler): NativeInputHandler => (event) => {
      if (event.target === textarea && active()) handler(event);
    };

    const onKeyPress: NativeInputHandler = (event) => event.stopImmediatePropagation();

    const onBeforeInput: NativeInputHandler = () => {
      before = textarea.value;
    };

    const onInput: NativeInputHandler = (event) => {
      if (event.isComposing) return;
      event.stopImmediatePropagation();
      if (before === null) log('itty: input arrived without beforeinput, sending its data');
      const text = before === null ? (event.data ?? '') : TextEdit.between(before, textarea.value);
      before = null;
      if (text) send(text);
    };

    root.addEventListener(Dom.event.keyPress, forTextarea(onKeyPress), CAPTURE);
    root.addEventListener(Dom.event.beforeInput, forTextarea(onBeforeInput), CAPTURE);
    root.addEventListener(Dom.event.input, forTextarea(onInput), CAPTURE);

    return {
      terminalHandles(event) {
        if (!active() || event.type !== Dom.event.keyDown) return true;
        if (isPlainCharacter(event)) return false;
        if (event.key === BACKSPACE && textarea.value !== '') return false;
        if (!MODIFIER_KEYS.has(event.key)) textarea.value = '';
        return true;
      },
    };
  };

  return { create };
})();

if (typeof module !== 'undefined') module.exports = NativeInput;
