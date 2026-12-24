import { helper } from '@ember/component/helper';
import translate from '@fleetbase/ember-ui/utils/translate';

export default helper(function joinColumnList([selectedColumns, tableName]) {
    if (!selectedColumns || !selectedColumns.length) {
        return translate('ember-ui-js.no-columns-selected', 'No columns selected');
    }

    return selectedColumns
        .map((column) => {
            let columnStr = `${tableName}.${column.name}`;
            if (column.alias) {
                columnStr += ` AS ${column.alias}`;
            }
            return columnStr;
        })
        .join(', ');
});
