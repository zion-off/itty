const NativeInput = (() => {
    const CAPTURE = true;
    const BACKSPACE = 'Backspace';
    const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']);
    const isPlainCharacter = (event) => event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey;
    const create = ({ root, textarea, active, send, log = console.warn }) => {
        let before = null;
        const forTextarea = (handler) => (event) => {
            if (event.target === textarea && active())
                handler(event);
        };
        const onKeyPress = (event) => event.stopImmediatePropagation();
        const onBeforeInput = () => {
            before = textarea.value;
        };
        const onInput = (event) => {
            if (event.isComposing)
                return;
            event.stopImmediatePropagation();
            if (before === null)
                log('itty: input arrived without beforeinput, sending its data');
            const text = before === null ? (event.data ?? '') : TextEdit.between(before, textarea.value);
            before = null;
            if (text)
                send(text);
        };
        root.addEventListener(Dom.event.keyPress, forTextarea(onKeyPress), CAPTURE);
        root.addEventListener(Dom.event.beforeInput, forTextarea(onBeforeInput), CAPTURE);
        root.addEventListener(Dom.event.input, forTextarea(onInput), CAPTURE);
        return {
            terminalHandles(event) {
                if (!active() || event.type !== Dom.event.keyDown)
                    return true;
                if (isPlainCharacter(event))
                    return false;
                if (event.key === BACKSPACE && textarea.value !== '')
                    return false;
                if (!MODIFIER_KEYS.has(event.key))
                    textarea.value = '';
                return true;
            },
        };
    };
    return { create };
})();
if (typeof module !== 'undefined')
    module.exports = NativeInput;
