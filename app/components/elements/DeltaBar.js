import React from 'react';
import { utils as vizUtils } from '@tidepool/viz';
import { DeltaBar as BaseDeltaBar } from '@tidepool/design-system';

const { formatStatsPercentage } = vizUtils.stat;

export function DeltaBar(props) {
  return <BaseDeltaBar formatPercentage={formatStatsPercentage} {...props} />;
}

DeltaBar.propTypes = BaseDeltaBar.propTypes;

export default DeltaBar;
