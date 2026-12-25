/**
 * The style of a vector map, with its place names in the language of the console.
 *
 * OpenFreeMap's styles write a name twice, in Latin letters and in the local script. The
 * vector tiles hold more: `name` (as signs there say it), `name:latin` and `name:ru`,
 * `name:en` and so on, where OpenStreetMap has them.
 */

const styles = new Map();

/**
 * The language maps are labelled in: the console's, as `<html lang>` says it.
 *
 * @return {String} a language code such as 'ru'
 */
export function mapLanguage() {
    return (document.documentElement.lang || 'en').toLowerCase().split('-')[0];
}

/**
 * A MapLibre expression for the name of a place in a language. A place without a name in
 * that language keeps the one it has: the local one if readers of the language can read
 * its letters, else the Latin one. Streets in Russia have a Russian `name` and no `name:ru`.
 *
 * @param {String} language
 * @return {Array}
 */
export function nameIn(language) {
    const name = ['coalesce', ['get', 'name'], ''];
    const latin = ['coalesce', ['get', 'name:latin'], ['get', 'name']];
    // MapLibre has no regular expressions, but compares text by its first letters.
    const local = ['ru', 'uk', 'be', 'bg', 'kk', 'ky', 'tg', 'mn', 'sr', 'mk'].includes(language) ? ['case', ['all', ['>=', name, '\u0400'], ['<', name, '\u0530']], name, latin] : latin;

    return ['coalesce', ['get', `name:${language}`], local];
}

/**
 * The same style with its names in a language. Road numbers and house numbers stay.
 *
 * @param {Object} style a MapLibre style
 * @param {String} language
 * @return {Object}
 */
export function localizeStyle(style, language) {
    const layers = style.layers.map((layer) => {
        const field = layer.layout?.['text-field'];
        if (!field || !JSON.stringify(field).includes('name')) {
            return layer;
        }

        return { ...layer, layout: { ...layer.layout, 'text-field': nameIn(language) } };
    });

    return { ...style, layers };
}

/** The first group a layer fits says its dark colour, an entry of the dark palette and how solid it is. */
const DARK_LINES = [
    [/^boundary_3/, 'label', 0.35],
    [/^boundary/, 'label', 0.7],
    [/^waterway/, 'water'],
    [/^park/, 'park'],
    // With their casing, which is all there is of a highway on a map of a country.
    [/motorway|trunk_primary/, 'highway'],
    [/casing/, 'halo'],
    [/rail/, 'border'],
    [/^aeroway/, 'road'],
    [/./, 'road'],
];
const DARK_FILLS = [
    [/^water$/, 'water'],
    [/^(park|landcover_(wood|grass)|landuse_(pitch|track|cemetery))/, 'park', 0.8],
    [/^(building|aeroway)/, 'road', 0.45],
    [/./, 'road', 0.18],
];
const DARK_LABELS = [
    [/^label_(country|city|town)/, 'text'],
    [/^water/, 'label', 0.7],
    [/./, 'label'],
];

function darkColor(groups, id, palette) {
    const [, name, alpha = 1] = groups.find(([pattern]) => pattern.test(id));
    return `rgba(${palette[name].join(', ')}, ${alpha})`;
}

/**
 * A light style in the console's dark colours. OpenFreeMap's own dark style is black, with
 * roads and names that hardly show.
 *
 * @param {Object} style a MapLibre style with OpenFreeMap's "liberty" layers
 * @param {Object} darkPalette `[r, g, b]` colours, see darkMapPalette
 * @return {Object}
 */
export function darkenStyle(style, darkPalette) {
    const layers = [];
    const { major, label } = darkPalette;
    const palette = { ...darkPalette, highway: major.map((value, i) => Math.round(value + (label[i] - value) * 0.25)) };

    for (const layer of style.layers) {
        const { id, type, paint = {}, layout = {} } = layer;

        // The relief picture, the patterns and the 3D buildings are made for a light map.
        if (type === 'raster' || type === 'fill-extrusion' || paint['fill-pattern']) {
            continue;
        }

        if (type === 'background') {
            layers.push({ ...layer, paint: { 'background-color': darkColor([[/./, 'land']], id, palette) } });
        } else if (type === 'fill') {
            layers.push({ ...layer, paint: { 'fill-color': darkColor(DARK_FILLS, id, palette) } });
        } else if (type === 'line') {
            layers.push({ ...layer, paint: { ...paint, 'line-color': darkColor(DARK_LINES, id, palette) } });
        } else if (/shield/.test(id)) {
            // A number on a light plate reads well as it is.
            layers.push(layer);
        } else {
            const dark = { ...paint, 'text-color': darkColor(DARK_LABELS, id, palette), 'text-halo-color': darkColor([[/./, 'halo']], id, palette), 'text-halo-width': 1.4, 'text-halo-blur': 0 };
            // The dot of a town is black; its name stands where the dot was.
            const shown = /^label_/.test(id) ? { ...layout, 'icon-image': '', 'text-anchor': 'center', 'text-offset': [0, 0] } : layout;
            layers.push({ ...layer, paint: dark, layout: shown });
        }
    }

    return { ...style, layers };
}

/**
 * Download a style once per page; a failed download may be tried again.
 *
 * @param {String} url
 * @return {Promise<Object>}
 */
export function fetchStyle(url) {
    if (!styles.has(url)) {
        const request = fetch(url).then((response) => {
            if (!response.ok) {
                throw new Error(`The map style answered ${response.status}`);
            }
            return response.json();
        });
        request.catch(() => styles.delete(url));
        styles.set(url, request);
    }

    return styles.get(url);
}
