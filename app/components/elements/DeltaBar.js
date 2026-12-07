import React from 'react';
import PropTypes from 'prop-types';
import { Text, Box, Flex } from 'theme-ui';
import { withTranslation } from 'react-i18next';
import isEqual from 'lodash/isEqual';
import map from 'lodash/map';
import { utils as vizUtils, colors as vizColors } from '@tidepool/viz';
const { bankersRound, formatStatsPercentage } = vizUtils.stat;

import { colors, radii } from '../../themes/baseTheme';

export const DeltaBar = React.memo(props => {
  const { delta, max, ...themeProps } = props;
  const values = [delta, 0].sort();
  const labelMaxPercentage = 100;

  // The delta is rounded before it is formatted, so that a change below 1% is labelled as 0 or 1
  const labels = map(values, value => (Math.abs(value) <= labelMaxPercentage
    ? formatStatsPercentage(Math.abs(bankersRound(value) / 100))
    : labelMaxPercentage
  ));

  const colorsArray = [colors.bg.veryLow, colors.bg.target];

  return (
    <Box {...themeProps}>
      <Flex
        className="range-summary-bars"
        sx={{ width: '120px', justifyContent: ['flex-end', 'center'], alignItems: 'center' }}
      >
        {map(values, (value, i) => (
          <Flex
            key={`delta-value-${i}`}
            py="6px"
            sx={{
              flexBasis: '50%',
              flexDirection: i === 0 ? 'row' : 'row-reverse',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 1,
              borderRight: i === 0 ? `1px solid ${vizColors.gray10}` : 'none'
            }}
          >
            {value !== 0 && (
              <Text
                as={Flex}
                sx={{
                  fontSize: 'inherit',
                  fontWeight: 'inherit',
                  color: 'inherit',
                  justifyContent: i === 0 ? 'flex-end' : 'flex-start'
                }}
              >
                {labels[i]}
              </Text>
            )}

            <Box
              className={`range-summary-bars-${i}`}
              key={i}
              sx={{
                height: '18px',
                backgroundColor: colorsArray[i],
                flexBasis: `${Math.abs((value / max) * 100)}%`,
                borderTopLeftRadius: i === 0 ? `${radii.input}px` : 0,
                borderBottomLeftRadius: i === 0 ? `${radii.input}px` : 0,
                borderTopRightRadius: i === 0 ? 0 : `${radii.input}px`,
                borderBottomRightRadius: i === 0 ? 0 : `${radii.input}px`,
              }}
            />
          </Flex>
        ))}
      </Flex>
    </Box>
  );
}, isEqual);

DeltaBar.propTypes = {
  delta: PropTypes.number.isRequired,
  max: PropTypes.number.isRequired,
};

export default withTranslation()(DeltaBar);
