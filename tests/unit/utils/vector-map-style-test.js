import { module, test } from 'qunit';
import { darkenStyle, fetchStyle, localizeStyle, mapLanguage, nameIn } from '@fleetbase/ember-ui/utils/vector-map-style';

const PALETTE = { land: [1, 1, 1], water: [2, 2, 2], road: [3, 3, 3], park: [4, 4, 4], major: [100, 100, 100], label: [200, 200, 200], text: [7, 7, 7], halo: [8, 8, 8], border: [9, 9, 9] };

module('Unit | Utility | vector-map-style', function (hooks) {
    hooks.beforeEach(function () {
        this.lang = document.documentElement.lang;
        this.fetch = window.fetch;
    });

    hooks.afterEach(function () {
        document.documentElement.lang = this.lang;
        window.fetch = this.fetch;
    });

    test('the language is the one of the page', function (assert) {
        document.documentElement.lang = 'ru-RU';
        assert.strictEqual(mapLanguage(), 'ru');
        document.documentElement.lang = '';
        assert.strictEqual(mapLanguage(), 'en');
    });

    test('names are in the language, and numbers stay', function (assert) {
        const shield = { id: 'shield', layout: { 'text-field': ['to-string', ['get', 'ref']] } };
        const road = { id: 'road' };
        const style = { version: 8, layers: [{ id: 'city', layout: { 'text-field': ['get', 'name_en'], 'text-size': 12 } }, shield, road] };

        const localized = localizeStyle(style, 'ru');

        assert.deepEqual(localized.layers[0].layout, { 'text-field': nameIn('ru'), 'text-size': 12 });
        assert.strictEqual(localized.layers[1], shield);
        assert.strictEqual(localized.layers[2], road);
        assert.strictEqual(localized.version, 8);
        assert.deepEqual(style.layers[0].layout['text-field'], ['get', 'name_en'], 'the downloaded style is not changed');
    });

    test('a place without a name in the language keeps one its readers can read', function (assert) {
        assert.deepEqual(nameIn('en'), ['coalesce', ['get', 'name:en'], ['coalesce', ['get', 'name:latin'], ['get', 'name']]]);
        assert.strictEqual(nameIn('ru')[2][0], 'case', 'a local name in Cyrillic, else the Latin one');
    });

    test('the dark look: the console colours, with highways that show', function (assert) {
        const layers = [
            { id: 'background', type: 'background', paint: { 'background-color': '#fff' } },
            { id: 'natural_earth', type: 'raster' },
            { id: 'landcover_wetland', type: 'fill', paint: { 'fill-pattern': 'x' } },
            { id: 'building-3d', type: 'fill-extrusion' },
            { id: 'water', type: 'fill', paint: { 'fill-color': 'blue' } },
            { id: 'road_motorway_casing', type: 'line', paint: { 'line-color': 'orange', 'line-width': 2 } },
            { id: 'road_minor', type: 'line', paint: { 'line-color': 'white' } },
            { id: 'label_city', type: 'symbol', paint: { 'text-color': '#000' }, layout: { 'icon-image': 'dot', 'text-size': 14 } },
            { id: 'poi_r1', type: 'symbol', layout: { 'icon-image': 'shop' } },
            { id: 'highway-shield-non-us', type: 'symbol' },
        ];

        const dark = darkenStyle({ layers }, PALETTE).layers;
        const paint = Object.fromEntries(dark.map((layer) => [layer.id, layer.paint]));

        assert.deepEqual(
            dark.map((layer) => layer.id),
            ['background', 'water', 'road_motorway_casing', 'road_minor', 'label_city', 'poi_r1', 'highway-shield-non-us']
        );
        assert.strictEqual(paint.background['background-color'], 'rgba(1, 1, 1, 1)');
        assert.strictEqual(paint.water['fill-color'], 'rgba(2, 2, 2, 1)');
        assert.deepEqual(paint.road_motorway_casing, { 'line-color': 'rgba(125, 125, 125, 1)', 'line-width': 2 });
        assert.strictEqual(paint.road_minor['line-color'], 'rgba(3, 3, 3, 1)');
        assert.strictEqual(paint.label_city['text-color'], 'rgba(7, 7, 7, 1)');
        assert.deepEqual(dark[4].layout, { 'icon-image': '', 'text-size': 14, 'text-anchor': 'center', 'text-offset': [0, 0] });
        assert.strictEqual(dark[5].layout['icon-image'], 'shop');
        assert.strictEqual(dark[6], layers[9]);
    });

    test('a style is downloaded once, and again after a failure', async function (assert) {
        let answers = [{ ok: false, status: 503 }, { ok: true, json: () => ({ layers: [] }) }];
        window.fetch = () => {
            assert.step('fetch');
            return Promise.resolve(answers.shift());
        };

        await assert.rejects(fetchStyle('https://style.test/a'), /503/);
        assert.deepEqual(await fetchStyle('https://style.test/a'), { layers: [] });
        await fetchStyle('https://style.test/a');
        assert.verifySteps(['fetch', 'fetch']);
    });
});
