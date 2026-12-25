import { module, test } from 'qunit';
import { setupRenderingTest } from 'dummy/tests/helpers';
import { render, waitUntil, find } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { mapLibrary } from '@fleetbase/ember-ui/utils/lazy-libraries';
import { registerThemedTileLayer } from '@fleetbase/ember-ui/instance-initializers/register-leaflet-themed-tile-layer';

const TILE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
const loadedImage = () => waitUntil(() => find('img.leaflet-tile-loaded') && !find('canvas.leaflet-tile'), { timeout: 3000 });
const loadedCanvas = () => waitUntil(() => find('canvas.leaflet-tile-loaded') && !find('img.leaflet-tile'), { timeout: 5000 });

module('Integration | Component | leaflet-themed-tile-layer', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.theme = document.body.dataset.theme;
        document.body.dataset.theme = 'light';
        registerThemedTileLayer(this.owner);
    });

    hooks.afterEach(function () {
        document.body.dataset.theme = this.theme;
    });

    test('it follows the console theme, cross-fading in place', async function (assert) {
        this.set('source', TILE);
        let map;
        this.set('onLoad', (event) => (map = event.target));

        await render(
            hbs`<div style="width:256px;height:256px"><LeafletMap @lat={{0}} @lng={{0}} @zoom={{2}} @onLoad={{this.onLoad}} as |layers|><layers.themed-tile @source={{this.source}} /></LeafletMap></div>`
        );
        await loadedImage();
        assert.dom('img.leaflet-tile').hasAttribute('src', TILE, 'light: the tiles as they are');

        document.body.dataset.theme = 'dark';
        await loadedCanvas();
        assert.dom('canvas.leaflet-tile').exists('dark: the tiles recoloured');
        assert.ok(map, 'the same map stayed up');

        this.set('source', { leafletTilePreset: 'custom', leafletTileUrl: TILE, mapTheme: 'light' });
        await loadedImage();
        assert.dom('img.leaflet-tile').exists("the settings' own theme decides when there is no @theme");
    });

    test('@theme wins over the console and the settings', async function (assert) {
        this.set('theme', 'dark');
        this.set('source', { leafletTilePreset: 'custom', leafletTileUrl: TILE, mapTheme: 'light' });

        await render(
            hbs`<div style="width:256px;height:256px"><LeafletMap @lat={{0}} @lng={{0}} @zoom={{2}} as |layers|><layers.themed-tile @source={{this.source}} @theme={{this.theme}} @zIndex={{2}} /></LeafletMap></div>`
        );
        await loadedCanvas();
        assert.dom('canvas.leaflet-tile').exists();
        assert.dom('.leaflet-tile-pane .leaflet-layer').hasStyle({ zIndex: '2' }, 'tile options pass through');

        this.set('theme', 'light');
        await loadedImage();
        assert.dom('img.leaflet-tile').exists();
    });

    test('no source shows the vector map, again when the language changes', async function (assert) {
        const { library } = mapLibrary;
        const { lang } = document.documentElement;
        const languages = [];
        mapLibrary.library = {
            Map: class {
                constructor({ style }) {
                    languages.push(style.layers[0].layout['text-field'][1][1]);
                }
                once(event, callback) {
                    callback();
                }
                remove() {}
                resize() {}
                jumpTo() {}
                redraw() {}
            },
        };
        const { fetch } = window;
        window.fetch = () => Promise.resolve({ ok: true, json: () => ({ layers: [{ id: 'city', type: 'symbol', layout: { 'text-field': ['get', 'name'] } }] }) });
        this.set('source', null);
        document.documentElement.lang = 'en-us';

        await render(hbs`<div style="width:256px;height:256px"><LeafletMap @lat={{0}} @lng={{0}} @zoom={{2}} as |layers|><layers.themed-tile @source={{this.source}} /></LeafletMap></div>`);
        await waitUntil(() => languages.length === 1, { timeout: 3000 });
        document.documentElement.lang = 'ru-ru';
        await waitUntil(() => languages.length === 2, { timeout: 3000 });

        assert.dom('.leaflet-vector-layer').exists();
        assert.deepEqual(languages, ['name:en', 'name:ru']);

        mapLibrary.library = library;
        document.documentElement.lang = lang;
        window.fetch = fetch;
    });
});
