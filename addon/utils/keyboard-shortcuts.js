import { modifierKeyLabel } from './shell';
import translate from '@fleetbase/ember-ui/utils/translate';

/**
 * The console's keyboard shortcuts, grouped for the shortcut sheet (K7).
 *
 * Only shortcuts the shell actually handles are listed: the command palette,
 * the dock, the taskbar, the settings bar, overlays and, when an assistant is
 * installed, the chat card's ⌘J.
 *
 * @param {Object} [options]
 * @param {String} [options.modifier] the command key's label (⌘ or Ctrl)
 * @param {Boolean} [options.assistant] whether a chat assistant is installed
 * @return {Array<{ id: String, label: String, shortcuts: Array<{ label: String, keys: String[] }> }>}
 */
export function shortcutGroups({ modifier = modifierKeyLabel(), assistant = false } = {}) {
    const mod = modifier.trim();
    const everywhere = [
        { label: translate('ember-ui-js.search-and-commands', 'Search and commands'), keys: [mod, 'K'] },
        assistant && { label: translate('ember-ui-js.chat-and-ai', 'Chat and AI'), keys: [mod, 'J'] },
        { label: translate('ember-ui-js.switch-module', 'Switch module'), keys: [mod, '1–9'] },
        { label: translate('ember-ui-js.customize-the-dock', 'Customize the dock'), keys: [mod, '0'] },
        { label: translate('ember-ui-js.focus-mode', 'Focus mode'), keys: ['⇧', mod, 'F'] },
        { label: translate('ember-ui-js.show-shortcuts', 'Show shortcuts'), keys: ['?'] },
        { label: translate('ember-ui-js.close-a-panel-or-dialog', 'Close a panel or dialog'), keys: ['Esc'] },
    ].filter(Boolean);

    return [
        { id: 'everywhere', label: translate('ember-ui-js.everywhere', 'Everywhere'), shortcuts: everywhere },
        {
            id: 'tabs',
            label: translate('ember-ui-js.tabs', 'Tabs'),
            shortcuts: [
                { label: translate('ember-ui-js.next-tab', 'Next tab'), keys: ['⌃', 'Tab'] },
                { label: translate('ember-ui-js.previous-tab', 'Previous tab'), keys: ['⌃', '⇧', 'Tab'] },
                { label: translate('ember-ui-js.open-beside-the-current-page', 'Open beside the current page'), keys: [mod, '\\'] },
            ],
        },
        {
            id: 'search',
            label: translate('ember-ui-js.search', 'Search'),
            shortcuts: [
                { label: translate('ember-ui-js.move-between-results', 'Move between results'), keys: ['↑', '↓'] },
                { label: translate('ember-ui-js.open-a-result', 'Open a result'), keys: ['⏎'] },
            ],
        },
        {
            id: 'settings',
            label: translate('ember-ui-js.settings', 'Settings'),
            shortcuts: [{ label: translate('ember-ui-js.save-changes-2', 'Save changes'), keys: [mod, 'S'] }],
        },
    ];
}

/**
 * The groups with only the shortcuts whose label contains `query`; groups left
 * empty are dropped.
 */
export function filterShortcutGroups(groups, query) {
    const needle = String(query ?? '')
        .trim()
        .toLowerCase();

    if (!needle) {
        return groups;
    }

    return groups
        .map((group) => ({ ...group, shortcuts: group.shortcuts.filter((shortcut) => shortcut.label.toLowerCase().includes(needle)) }))
        .filter((group) => group.shortcuts.length > 0);
}
