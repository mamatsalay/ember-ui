import { module, test } from 'qunit';
import { settled, waitUntil } from '@ember/test-helpers';
import createThemedTileLayer from '@fleetbase/ember-ui/utils/themed-tile-layer';
import { vectorLayerClass, PADDING } from '@fleetbase/ember-ui/utils/vector-tile-layer';
import { mapLibrary } from '@fleetbase/ember-ui/utils/lazy-libraries';

const L = window.L;
const TILE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
let styles = 0;
const source = (more = {}) => ({
    key: 'vector',
    url: `https://style.test/${++styles}`,
    vector: true,
    language: 'ru',
    dark: false,
    options: { attribution: 'Map', maxZoom: 20 },
    fallback: { key: 'picture', url: TILE, options: {} },
    ...more,
});

/** Stands in for MapLibre: it keeps what it is told and paints nothing. */
class FakeMap {
    calls = [];

    constructor(options) {
        if (FakeMap.broken) {
            throw new Error('no WebGL');
        }
        this.options = options;
        FakeMap.last = this;
    }
    once(event, callback) {
        this.idle = callback;
    }
    jumpTo(view) {
        this.view = view;
    }
    resize() {
        this.calls.push('resize');
    }
    redraw() {
        this.calls.push('redraw');
    }
    remove() {
        this.calls.push('remove');
    }
}

module('Unit | Utility | vector-tile-layer', function (hooks) {
    hooks.beforeEach(function () {
        this.library = mapLibrary.library;
        this.fetch = window.fetch;
        mapLibrary.library = { Map: FakeMap };
        FakeMap.broken = false;
        FakeMap.last = null;
        window.fetch = () => Promise.resolve({ ok: true, json: () => ({ layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#fff' } }] }) });

        this.element = document.createElement('div');
        this.element.style.cssText = 'width:200px;height:100px';
        document.body.appendChild(this.element);
        this.map = L.map(this.element, { zoomAnimation: false, fadeAnimation: false }).setView([41, 69], 5);
        this.painted = () => waitUntil(() => FakeMap.last);
    });

    hooks.afterEach(async function () {
        this.map.remove();
        this.element.remove();
        mapLibrary.library = this.library;
        window.fetch = this.fetch;
        await settled();
    });

    test('it paints the view of the map, wider than the map itself', async function (assert) {
        const layer = createThemedTileLayer(L, source(), { zIndex: 3, opacity: 0.5 }).addTo(this.map);
        await this.painted();
        const { options } = FakeMap.last;

        assert.strictEqual(options.zoom, 4, 'its zoom is one less than that of Leaflet');
        assert.ok(Math.abs(options.center[0] - 69) < 0.05 && Math.abs(options.center[1] - 41) < 0.05);
        assert.false(options.interactive);
        assert.deepEqual(options.transformConstrain('here', 1), { center: 'here', zoom: 1 }, 'the view is Leaflet’s, whatever it shows');
        const { style } = layer.getTileLayer().getContainer();
        assert.strictEqual(style.width, `${200 * (1 + 2 * PADDING)}px`);
        assert.strictEqual(style.zIndex, '3');
        assert.strictEqual(style.opacity, '0.5');
        assert.dom('.leaflet-control-attribution', this.element).includesText('Map');
    });

    test('it follows the map, and resizes only with it', async function (assert) {
        createThemedTileLayer(L, source()).addTo(this.map);
        await this.painted();
        const gl = FakeMap.last;

        this.map.setView([55, 37], 9, { animate: false });
        assert.strictEqual(gl.view.zoom, 8);
        assert.ok(Math.abs(gl.view.center[0] - 37) < 0.01);
        assert.notOk(gl.calls.includes('resize'));
        assert.ok(gl.calls.includes('redraw'));

        this.element.style.height = '150px';
        this.map.invalidateSize();
        assert.ok(gl.calls.includes('resize'));
    });

    test('while Leaflet zooms, the layer is scaled with it', async function (assert) {
        const Layer = vectorLayerClass(L);
        assert.strictEqual(vectorLayerClass(L), Layer, 'the class is made once per Leaflet');
        const layer = new Layer(source(), {}).addTo(this.map);
        layer._animateZoom({ zoom: 6, center: this.map.getCenter() });
        assert.notOk(layer.getContainer().style.transform.includes('scale(2)'), 'nothing to scale before it is painted');

        await this.painted();
        layer._animateZoom({ zoom: 6, center: this.map.getCenter() });
        assert.ok(layer.getContainer().style.transform.includes('scale(2)'));
    });

    test('the dark look has its own colours', async function (assert) {
        createThemedTileLayer(L, source({ dark: true })).addTo(this.map);
        await this.painted();
        assert.ok(FakeMap.last.options.style.layers[0].paint['background-color'].startsWith('rgba('));
    });

    test('the pictures shown before leave once it is painted', async function (assert) {
        const layer = createThemedTileLayer(L, { key: 'before', url: TILE, options: {} }).addTo(this.map);
        const before = layer.getTileLayer();
        layer.setSource(source());
        await this.painted();
        assert.true(layer.hasLayer(before));

        FakeMap.last.idle();
        assert.false(layer.hasLayer(before));
    });

    test('where it cannot be drawn, the pictures take its place', async function (assert) {
        FakeMap.broken = true;
        const wanted = source();
        const layer = createThemedTileLayer(L, wanted).addTo(this.map);
        await waitUntil(() => this.element.querySelector('img.leaflet-tile'));

        assert.dom('.leaflet-vector-layer', this.element).doesNotExist();
        assert.false(layer.setSource(wanted), 'asked for again, it is not tried again');
        assert.true(layer.setSource(source({ key: 'other' })), 'another look is');
    });

    test('a layer removed while the map downloads stays removed', async function (assert) {
        const layer = createThemedTileLayer(L, source()).addTo(this.map);
        const { _ready: ready } = layer.getTileLayer();
        layer.remove();
        await ready;
        assert.strictEqual(FakeMap.last, null);

        layer.addTo(this.map);
        await this.painted();
        layer.remove();
        assert.ok(FakeMap.last.calls.includes('remove'));
    });
});
