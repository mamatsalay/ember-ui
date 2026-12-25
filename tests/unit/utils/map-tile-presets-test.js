import { module, test } from 'qunit';
import { TILE_PRESETS, TILE_PRESET_NAMES, tilePresetName, resolveMapTileSource } from '@fleetbase/ember-ui/utils/map-tile-presets';

const OSM = TILE_PRESETS.osm.light;
const osm = { leafletTilePreset: 'osm' };

module('Unit | Utility | map-tile-presets', function () {
    test('the presets', function (assert) {
        assert.deepEqual(TILE_PRESET_NAMES, ['openfreemap', 'osm', 'stadia', 'maptiler', 'custom']);
        assert.strictEqual(OSM, 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    });

    test('the preset a settings object asks for', function (assert) {
        assert.strictEqual(tilePresetName(), 'openfreemap', 'no settings means OpenFreeMap');
        assert.strictEqual(tilePresetName({ leafletTilePreset: 'stadia' }), 'stadia');
        assert.strictEqual(tilePresetName({ leafletTilePreset: 'bogus' }), 'openfreemap');
        assert.strictEqual(tilePresetName({ leafletTileUrl: '  https://t.test/{z}/{x}/{y}.png ' }), 'custom', 'settings saved before presets keep their custom URL');
        assert.strictEqual(tilePresetName({ leafletTileUrl: 42 }), 'openfreemap', 'a non-string URL is no URL');
    });

    test('OpenFreeMap is a vector map in the language of the page', function (assert) {
        const language = document.documentElement.lang;
        document.documentElement.lang = 'ru-ru';
        const light = resolveMapTileSource();
        const dark = resolveMapTileSource(null, 'dark');
        document.documentElement.lang = 'en-us';
        const english = resolveMapTileSource();
        document.documentElement.lang = language;

        assert.true(light.vector);
        assert.strictEqual(light.url, TILE_PRESETS.openfreemap.style);
        assert.strictEqual(light.language, 'ru');
        assert.false(light.dark);
        assert.true(dark.dark);
        assert.strictEqual(new Set([light.key, dark.key, english.key]).size, 3, 'each look and language is a source of its own');
        assert.ok(light.options.attribution.includes('OpenFreeMap'));
        assert.strictEqual(light.fallback.url, OSM);
        assert.true(dark.fallback.recolor);
    });

    test('OpenStreetMap is keyless, and recoloured when dark', function (assert) {
        const light = resolveMapTileSource(osm);
        assert.strictEqual(light.url, OSM);
        assert.false(light.recolor);
        assert.strictEqual(light.key, OSM);
        assert.strictEqual(light.options.maxZoom, 19);
        assert.ok(light.options.attribution.includes('OpenStreetMap'));

        const dark = resolveMapTileSource(osm, 'dark');
        assert.strictEqual(dark.url, OSM);
        assert.true(dark.recolor);
        assert.strictEqual(dark.key, `recolor:${OSM}`, 'the recoloured tiles are a different source');
    });

    test('Stadia uses its own dark style, with the organisation key when there is one', function (assert) {
        const keyless = resolveMapTileSource({ leafletTilePreset: 'stadia' }, 'dark');
        assert.strictEqual(keyless.url, TILE_PRESETS.stadia.dark, 'Stadia answers keyless on localhost');
        assert.false(keyless.recolor);

        const keyed = resolveMapTileSource({ leafletTilePreset: 'stadia', stadiaApiKey: ' a b ' }, 'light');
        assert.strictEqual(keyed.url, `${TILE_PRESETS.stadia.light}?api_key=a%20b`);
        assert.ok(keyed.options.attribution.includes('Stadia Maps'));
    });

    test('MapTiler needs a key, and falls back to OpenStreetMap without one', function (assert) {
        const missing = resolveMapTileSource({ leafletTilePreset: 'maptiler' }, 'dark');
        assert.strictEqual(missing.url, OSM);
        assert.true(missing.recolor);

        const keyed = resolveMapTileSource({ leafletTilePreset: 'maptiler', maptilerApiKey: 'k' }, 'dark');
        assert.strictEqual(keyed.url, `${TILE_PRESETS.maptiler.dark}?key=k`);
        assert.false(keyed.recolor);
    });

    test('custom URLs: the dark one when set, else the light one recoloured', function (assert) {
        const settings = { leafletTilePreset: 'custom', leafletTileUrl: 'https://l.test/{z}/{x}/{y}.png', leafletDarkTileUrl: 'https://d.test/{z}/{x}/{y}.png' };

        assert.deepEqual(resolveMapTileSource(settings, 'dark'), { key: 'https://d.test/{z}/{x}/{y}.png', url: 'https://d.test/{z}/{x}/{y}.png', recolor: false, options: { maxZoom: 20 } });
        assert.strictEqual(resolveMapTileSource(settings, 'light').url, 'https://l.test/{z}/{x}/{y}.png');

        const lightOnly = resolveMapTileSource({ ...settings, leafletDarkTileUrl: '' }, 'dark');
        assert.strictEqual(lightOnly.url, 'https://l.test/{z}/{x}/{y}.png');
        assert.true(lightOnly.recolor);

        const empty = resolveMapTileSource({ leafletTilePreset: 'custom' }, 'light');
        assert.strictEqual(empty.url, OSM, 'a custom preset with no URL shows OpenStreetMap');
    });

    test('a plain URL is a custom source', function (assert) {
        const source = resolveMapTileSource('https://t.test/{z}/{x}/{y}.png', 'dark');
        assert.strictEqual(source.url, 'https://t.test/{z}/{x}/{y}.png');
        assert.true(source.recolor);
    });
});
