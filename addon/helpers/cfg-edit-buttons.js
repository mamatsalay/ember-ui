import { helper } from '@ember/component/helper';
import translate from '@fleetbase/ember-ui/utils/translate';

export default helper(function cfgEditButtons([cfg], { permission, disabled, onClick }) {
    return [
        {
            type: 'default',
            text: translate('ember-ui-js.edit', 'Edit'),
            icon: 'pencil',
            iconPrefix: 'fas',
            permission,
            disabled,
            onClick: () => {
                if (typeof onClick === 'function') {
                    return onClick(cfg);
                }
                // default fallback
                cfg.isEditing = true;
            },
        },
    ];
});
