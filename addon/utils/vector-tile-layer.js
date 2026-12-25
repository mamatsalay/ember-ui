import { mapLibrary } from './lazy-libraries';
import { darkMapPalette } from './map-theme';
import { darkenStyle, fetchStyle, localizeStyle } from './vector-map-style';

/**
 * A Leaflet layer that draws a vector map (a MapLibre style) under the other layers.
 *
 * Leaflet stays in charge: it owns the gestures, the markers and the view, and MapLibre only
 * paints the same view into one canvas. A vector map is drawn for the screen it is on, so it
 * is sharp on a dense screen and at any zoom, and its names can be in any language.
 *
 * It fires `load` when the map is painted, and `unavailable` when it cannot be: the browser
 * has no WebGL, or the library or the style did not download.
 */

/** How much more than the map is painted on each side, so a drag does not show the edge. */
export const PADDING = 0.15;

/** MapLibre's world is 512 px wide at zoom 0, Leaflet's 256. */
const ZOOM_OFFSET = -1;

const classes = new WeakMap();

export function vectorLayerClass(L) {
    if (!classes.has(L)) {
        classes.set(
            L,
            L.Layer.extend({
                // Leaflet copies these for each layer.
                // eslint-disable-next-line ember/avoid-leaking-state-in-ember-objects
                options: { pane: 'tilePane', maxZoom: 20 },

                initialize(source, options) {
                    this._source = source;
                    L.setOptions(this, options);
                },

                getEvents() {
                    const events = { move: this._sync, zoom: this._sync, viewreset: this._sync, resize: this._sync };
                    if (this._zoomAnimated) {
                        events.zoomanim = this._animateZoom;
                    }
                    return events;
                },

                onAdd() {
                    const animated = this._zoomAnimated ? 'leaflet-zoom-animated' : 'leaflet-zoom-hide';
                    this._container = L.DomUtil.create('div', `leaflet-layer leaflet-vector-layer ${animated}`, this.getPane());
                    this._container.style.zIndex = this.options.zIndex ?? 1;
                    this._container.style.opacity = this.options.opacity ?? 1;
                    this._ready = this._start(this._container);
                },

                onRemove() {
                    this._gl?.remove();
                    this._gl = null;
                    this._container.remove();
                    this._container = null;
                },

                getContainer() {
                    return this._container;
                },

                async _start(container) {
                    try {
                        const [library, style] = await Promise.all([mapLibrary.load(), fetchStyle(this._source.url)]);
                        // Removed, or removed and added again, while they downloaded.
                        if (this._container !== container) {
                            return;
                        }

                        const names = localizeStyle(style, this._source.language);
                        this._place();
                        const { center, zoom } = this._view();
                        this._gl = new library.Map({
                            container,
                            style: this._source.dark ? darkenStyle(names, darkMapPalette()) : names,
                            center,
                            zoom,
                            interactive: false,
                            attributionControl: false,
                            fadeDuration: 0,
                            trackResize: false,
                            // MapLibre would move a view that shows more than the world.
                            transformConstrain: (lngLat, wanted) => ({ center: lngLat, zoom: wanted }),
                        });
                        this._gl.once('idle', () => this.fire('load'));
                    } catch (error) {
                        if (this._container === container) {
                            this.fire('unavailable', { error });
                        }
                    }
                },

                /** Lay the container over the map and its padding. */
                _place() {
                    const map = this._map;
                    const size = map.getSize();
                    const padding = size.multiplyBy(PADDING).round();
                    const full = size.add(padding.multiplyBy(2));
                    const corner = map.containerPointToLayerPoint(padding.multiplyBy(-1));
                    const resized = !this._size?.equals(full);

                    if (resized) {
                        this._size = full;
                        this._container.style.width = `${full.x}px`;
                        this._container.style.height = `${full.y}px`;
                    }

                    L.DomUtil.setPosition(this._container, corner);
                    this._corner = map.layerPointToLatLng(corner);
                    return resized;
                },

                _view() {
                    const map = this._map;
                    const center = map.containerPointToLatLng(map.getSize().divideBy(2));
                    return { center: [center.lng, center.lat], zoom: map.getZoom() + ZOOM_OFFSET };
                },

                _sync() {
                    if (!this._gl) {
                        return;
                    }

                    if (this._place()) {
                        this._gl.resize();
                    }
                    this._gl.jumpTo(this._view());
                    // Painted now and not in the next frame, so it moves with the markers.
                    this._gl.redraw();
                },

                /** Leaflet scales the layer to the new zoom, then `zoom` paints it there. */
                _animateZoom(event) {
                    if (this._corner) {
                        const scale = this._map.getZoomScale(event.zoom);
                        L.DomUtil.setTransform(this._container, this._map._latLngToNewLayerPoint(this._corner, event.zoom, event.center), scale);
                    }
                },
            })
        );
    }

    return classes.get(L);
}
