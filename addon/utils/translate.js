let translator = null;
let knownTexts = { messages: null, keys: new Map() };

/**
 * Sets where `translate` takes its text from. The console calls this once at boot with its intl
 * service; `null` goes back to the English text.
 *
 * @param {{ exists: Function, t: Function } | null} intl
 */
export function setTranslator(intl) {
    translator = intl;
}

/**
 * Translates text that lives in JavaScript, where the `t` helper cannot reach. The English text is
 * returned when there is no translator or language yet, or the key is missing.
 *
 * Text in a module constant has to sit behind a getter (`get label() { return translate(…); }`),
 * so it is read when it is shown and follows a change of language.
 *
 * @param {string} key
 * @param {string} text English text, with `{name}` where a value goes
 * @param {Object} [values]
 * @returns {string}
 */
export default function translate(key, text, values = {}) {
    if (translator?.locale?.length && translator.exists(key)) {
        return translator.t(key, { ...values, htmlSafe: false });
    }

    return text.replace(/\{(\w+)\}/g, (match, name) => (name in values ? String(values[name]) : match));
}

/**
 * The key of an English text that some module translates for its JavaScript (sections named `…-js`).
 * Read again when a module that loads later adds its translations.
 */
function keyOfText(text) {
    const messages = translator.translationsFor?.('en-us');
    if (!messages) {
        return undefined;
    }

    if (messages !== knownTexts.messages) {
        knownTexts = { messages, keys: new Map() };
        for (const key in messages) {
            const message = messages[key];
            if (/^[\w-]+-js\./.test(key) && typeof message === 'string' && !knownTexts.keys.has(message)) {
                knownTexts.keys.set(message, key);
            }
        }
    }

    return knownTexts.keys.get(text);
}

/**
 * Translates a text that a module registered in English before the language was known: the name of
 * a widget or a menu shortcut. Those names also make ids and addresses, so they stay English where
 * they are registered and are translated only where they are shown.
 *
 * @param {string} text English text
 * @returns {string} the text itself when no module translates it
 */
export function translateText(text) {
    if (typeof text !== 'string' || !text || !translator?.locale?.length) {
        return text;
    }

    const key = keyOfText(text);
    return key ? translator.t(key, { htmlSafe: false }) : text;
}
