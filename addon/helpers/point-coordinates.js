import { helper } from '@ember/component/helper';
import Point from '@fleetbase/fleetops-data/utils/geojson/point';
import translate from '@fleetbase/ember-ui/utils/translate';

export default helper(function pointCoordinates([point]) {
    if (point instanceof Point) {
        return `${point.coordinates[1]} ${point.coordinates[0]}`;
    }

    return translate('ember-ui-js.invalid-coordinates', 'Invalid coordinates');
});
