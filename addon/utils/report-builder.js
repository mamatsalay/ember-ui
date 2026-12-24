import translate from '@fleetbase/ember-ui/utils/translate';
export const DEFAULT_LIMIT = 100;
export const DEFAULT_PAGE = 1;
export const EMPTY_QUERY = Object.freeze({
    select: [],
    from: null,
    joins: [],
    where: [],
    groupBy: [],
    having: [],
    orderBy: [],
    limit: DEFAULT_LIMIT,
});

export const AGGREGATE_FUNCTIONS = [
    {
        value: null,
        get label() {
            return translate('ember-ui-js.none', 'None');
        },
    },
    {
        value: 'COUNT',
        get label() {
            return translate('ember-ui-js.count', 'Count');
        },
    },
    {
        value: 'SUM',
        get label() {
            return translate('ember-ui-js.sum', 'Sum');
        },
    },
    {
        value: 'AVG',
        get label() {
            return translate('ember-ui-js.average', 'Average');
        },
    },
    {
        value: 'MIN',
        get label() {
            return translate('ember-ui-js.minimum', 'Minimum');
        },
    },
    {
        value: 'MAX',
        get label() {
            return translate('ember-ui-js.maximum', 'Maximum');
        },
    },
];

export const JOIN_TYPES = [
    {
        value: 'inner',
        get label() {
            return translate('ember-ui-js.inner', 'Inner');
        },
    },
    {
        value: 'left',
        get label() {
            return translate('ember-ui-js.left', 'Left');
        },
    },
    {
        value: 'right',
        get label() {
            return translate('ember-ui-js.right', 'Right');
        },
    },
    {
        value: 'full',
        get label() {
            return translate('ember-ui-js.full', 'Full');
        },
    },
];

export const OPERATORS = [
    { value: '=', label: '=' },
    { value: '!=', label: '!=' },
    { value: '>', label: '>' },
    { value: '>=', label: '>=' },
    { value: '<', label: '<' },
    { value: '<=', label: '<=' },
    { value: 'LIKE', label: 'LIKE' },
    { value: 'NOT LIKE', label: 'NOT LIKE' },
    { value: 'IN', label: 'IN' },
    { value: 'NOT IN', label: 'NOT IN' },
    { value: 'IS NULL', label: 'IS NULL' },
    { value: 'IS NOT NULL', label: 'IS NOT NULL' },
];

export function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj ?? {}));
}

export function emptyJoin() {
    return { type: 'inner', table: null, alias: null, on: [{ left: null, operator: '=', right: null }] };
}

export function emptyWhere() {
    return { column: null, operator: '=', value: '', type: 'string', logic: 'AND' };
}

export function emptyOrder() {
    return { column: null, direction: 'asc' };
}

export default function reportBuilder() {
    return true;
}
