import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector, useDispatch } from 'react-redux';
import { SegmentedControl, Segment } from '../../components/SegmentedControl';
import { setCategory, setOffset, CATEGORY } from '../tideDashboardSlice';
import { colors as vizColors } from '@tidepool/viz';
import { Box, Flex, Text } from 'theme-ui';
import useTideDashboardPatients from '../useTideDashboardPatients';
import isFinite from 'lodash/isFinite';

const { VERY_LOW, ANY_LOW, DROP_IN_TIR, ANY_HIGH, VERY_HIGH, LOW_CGM_WEAR, TARGET } = CATEGORY;

const Indicator = ({ color }) => (
  <Box
    mr={1}
    sx={{ display: 'inline-block', minWidth: '8px', minHeight: '8px', borderRadius: '50%', backgroundColor: color }}
  >
  </Box>
);

const SegmentLabel = ({ text, category, color }) => {
  const { data, isSuccess } = useTideDashboardPatients({
    categoryOverride: category,
    offsetOverride: 0, // offset doesnt affect count; hold at 0 to minimize refetching
  });

  const count = isSuccess ? data?.meta?.count : null;

  if (!text || !category) return null;

  const renderedText = (() => {
    if (!isFinite(count)) return text;

    if (count > 999) return `${text} (999+)`;

    return `${text} (${count})`;
  })();

  return (
    <>
      {color && <Indicator color={color}/>}
      <Text sx={{ whiteSpace: 'nowrap'}}>{renderedText}</Text>
    </>
  );
};

const FilterByCategory = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const category = useSelector(state => state.blip.tideDashboard.category);

  const handleChange = (category) => {
    dispatch(setCategory(category));
    dispatch(setOffset(0));
  };

  return (<Flex mb={3} sx={{ justifyContent: 'center' }}>
    <SegmentedControl>
      <Segment selected={category === VERY_LOW} onClick={() => handleChange(VERY_LOW)}>
        <SegmentLabel text={t('Very Low')} category={VERY_LOW} color={vizColors.veryLow} />
      </Segment>
      <Segment selected={category === ANY_LOW} onClick={() => handleChange(ANY_LOW)}>
        <SegmentLabel text={t('Low')} category={ANY_LOW} color={vizColors.low} />
      </Segment>
      <Segment selected={category === DROP_IN_TIR} onClick={() => handleChange(DROP_IN_TIR)}>
        <SegmentLabel text={t('Drop in TIR')} category={DROP_IN_TIR} color={vizColors.gold30} />
      </Segment>
      <Segment selected={category === ANY_HIGH} onClick={() => handleChange(ANY_HIGH)}>
        <SegmentLabel text={t('High')} category={ANY_HIGH} color={vizColors.high} />
      </Segment>
      <Segment selected={category === VERY_HIGH} onClick={() => handleChange(VERY_HIGH)}>
        <SegmentLabel text={t('Very High')} category={VERY_HIGH} color={vizColors.veryHigh} />
      </Segment>
      <Segment selected={category === LOW_CGM_WEAR} onClick={() => handleChange(LOW_CGM_WEAR)}>
        <SegmentLabel text={t('Low CGM Wear')} category={LOW_CGM_WEAR} color={vizColors.gold30} />
      </Segment>
      <Segment selected={category === TARGET} onClick={() => handleChange(TARGET)}>
        <SegmentLabel text={t('Meeting Targets')} category={TARGET} color={vizColors.target} />
      </Segment>
    </SegmentedControl>
  </Flex>);
};

export default FilterByCategory;
