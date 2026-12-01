import React from 'react';
import { utils as vizUtils } from '@tidepool/viz';
import { DateRangePicker as BaseDateRangePicker } from '@tidepool/design-system';

const { getChartDateBoundFormat } = vizUtils.datetime;

export function DateRangePicker(props) {
  return <BaseDateRangePicker getDisplayFormat={getChartDateBoundFormat} {...props} />;
}

DateRangePicker.propTypes = BaseDateRangePicker.propTypes;

export default DateRangePicker;
