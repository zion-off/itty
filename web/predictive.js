const PredictiveText = (() => {
    const STORED_ON = 'on';
    const STORED_OFF = 'off';
    const AUTOCORRECT_ATTR = 'autocorrect';
    const SPELLCHECK_ATTR = 'spellcheck';
    const create = ({ textarea, storage, key, onChange = () => { } }) => {
        const load = () => {
            try {
                return storage.getItem(key) !== STORED_OFF;
            }
            catch (error) {
                console.warn('itty: predictive text setting not read, using the default', error);
                return true;
            }
        };
        const save = (value) => {
            try {
                storage.setItem(key, value ? STORED_ON : STORED_OFF);
            }
            catch (error) {
                console.warn('itty: predictive text setting not saved', error);
            }
        };
        const apply = (value) => {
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
if (typeof module !== 'undefined')
    module.exports = PredictiveText;
