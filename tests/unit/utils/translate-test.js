import { module, test } from 'qunit';
import translate, { setTranslator, translateText } from '@fleetbase/ember-ui/utils/translate';

module('Unit | Utility | translate', function (hooks) {
    hooks.afterEach(function () {
        setTranslator(null);
    });

    test('without a translator it returns the English text with its values', function (assert) {
        assert.strictEqual(translate('x.saved', 'Saved.'), 'Saved.');
        assert.strictEqual(translate('x.left', '{count} left of {total}', { count: 0 }), '0 left of {total}');
    });

    test('it takes the text from the translator', function (assert) {
        const texts = { 'x.left': (values) => `Осталось: ${values.count}` };
        setTranslator({ locale: ['ru-ru'], exists: (key) => key in texts, t: (key, values) => texts[key](values) });

        assert.strictEqual(translate('x.left', '{count} left', { count: 2 }), 'Осталось: 2');
        assert.strictEqual(translate('x.missing', 'Still English'), 'Still English');
    });

    test('before a language is set it returns the English text', function (assert) {
        setTranslator({ locale: undefined, exists: () => assert.ok(false, 'asked too early'), t: () => '' });
        assert.strictEqual(translate('x.saved', 'Saved.'), 'Saved.');
    });

    test('a registered English text is found among the texts of the modules', function (assert) {
        let messages = { 'ledger-js.wallets': 'Wallets', 'ledger.menu.wallets': 'Invoices' };
        const russian = { 'ledger-js.wallets': 'Кошельки', 'iam-js.roles': 'Роли' };
        setTranslator({ locale: ['ru-ru'], translationsFor: () => messages, t: (key) => russian[key] });

        assert.strictEqual(translateText('Wallets'), 'Кошельки');
        assert.strictEqual(translateText('Invoices'), 'Invoices', 'only the sections for JavaScript text count');
        assert.strictEqual(translateText('Roles'), 'Roles');

        messages = { ...messages, 'iam-js.roles': 'Roles' };
        assert.strictEqual(translateText('Roles'), 'Роли', 'a module that loads later adds its texts');
        assert.strictEqual(translateText(undefined), undefined);
    });
});
