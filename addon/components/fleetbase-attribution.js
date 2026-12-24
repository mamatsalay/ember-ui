import Component from '@glimmer/component';
import { inject as service } from '@ember/service';
import { action } from '@ember/object';
import config from 'ember-get-config';
import translate from '@fleetbase/ember-ui/utils/translate';

export default class FleetbaseAttributionComponent extends Component {
    @service modalsManager;

    licensingUrl = 'https://www.fleetbase.io';

    get disabled() {
        return config.APP?.disableFleetbaseAttribution === true;
    }

    get appVersion() {
        return config.version ? `v${config.version}` : null;
    }

    @action openLegalNotice() {
        this.modalsManager.show('modals/fleetbase-legal-notice', {
            title: translate('ember-ui-js.fleetbase-legal-notices', 'Fleetbase Legal Notices'),
            acceptButtonText: translate('ember-ui-js.done', 'Done'),
            acceptButtonIcon: 'check',
            hideDeclineButton: true,
            modalClass: 'modal-md fleetbase-legal-notice-modal',
        });
    }
}
