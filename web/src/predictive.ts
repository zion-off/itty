interface PredictiveTextarea {
  setAttribute(name: string, value: string): void;
}

interface PredictiveOptions {
  textarea: PredictiveTextarea;
  storage: KeyValueStorage;
  key: string;
  onChange?: (enabled: boolean) => void;
}

interface PredictiveInstance {
  enabled(): boolean;
  toggle(): void;
}

const PredictiveText = (() => {
  const STORED_ON = 'on';
  const STORED_OFF = 'off';
  const AUTOCORRECT_ATTR = 'autocorrect';
  const SPELLCHECK_ATTR = 'spellcheck';

  const create = ({ textarea, storage, key, onChange = () => {} }: PredictiveOptions): PredictiveInstance => {
    const load = () => {
      try {
        return storage.getItem(key) !== STORED_OFF;
      } catch (error) {
        console.warn('itty: predictive text setting not read, using the default', error);
        return true;
      }
    };

    const save = (value: boolean) => {
      try {
        storage.setItem(key, value ? STORED_ON : STORED_OFF);
      } catch (error) {
        console.warn('itty: predictive text setting not saved', error);
      }
    };

    const apply = (value: boolean) => {
      textarea.setAttribute(AUTOCORRECT_ATTR, value ? STORED_ON : STORED_OFF);
      textarea.setAttribute(SPELLCHECK_ATTR, String(value));
    };

    let current = load();
    apply(current);
    console.info('itty: predictive text', current ? STORED_ON : STORED_OFF);

    return {
      enabled: () => current,
      toggle() {
        current = !current;
        apply(current);
        save(current);
        console.info('itty: predictive text turned', current ? STORED_ON : STORED_OFF);
        onChange(current);
      },
    };
  };

  return { create };
})();

if (typeof module !== 'undefined') module.exports = PredictiveText;
