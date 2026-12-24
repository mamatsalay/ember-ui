import { helper } from '@ember/component/helper';
import { translateText } from '../utils/translate';

/** Shows a text that a module registered in English, such as a widget's name, in the user's language. */
export default helper(function translateTextHelper([text]) {
    return translateText(text);
});
