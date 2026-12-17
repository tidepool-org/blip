import { defaultQuerySet, summaryPeriod1DayQuerySet } from '@app/pages/clinicworkspace/TideDashboardV2/CGMExclusionQuerySets';
import { CATEGORY } from '@app/pages/clinicworkspace/TideDashboardV2/tideDashboardSlice';

describe('CGMExclusionQuerySets', () => {
  const { DEFAULT, VERY_LOW, ANY_LOW, DROP_IN_TIR, ANY_HIGH, VERY_HIGH, LOW_CGM_WEAR, TARGET } = CATEGORY;

  describe('defaultQuerySet', () => {
    it('returns correct query args for DEFAULT category', () => {
      expect(defaultQuerySet.getQueryParams(DEFAULT)).toStrictEqual({});
    });

    it('returns correct query args for VERY_LOW category', () => {
      expect(defaultQuerySet.getQueryParams(VERY_LOW)).toStrictEqual({
        'cgm.timeInVeryLowPercent': '>0.005', // >= 1%
      });
    });

    it('returns correct query args for ANY_LOW category', () => {
      expect(defaultQuerySet.getQueryParams(ANY_LOW)).toStrictEqual({
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '>=0.035', // >= 4%
      });
    });

    it('returns correct query args for DROP_IN_TIR category', () => {
      expect(defaultQuerySet.getQueryParams(DROP_IN_TIR)).toStrictEqual({
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '<0.035', // < 4%
        'cgm.timeInTargetPercentDelta': '<-0.145', // <= -15%
      });
    });

    it('returns correct query args for ANY_HIGH category', () => {
      expect(defaultQuerySet.getQueryParams(ANY_HIGH)).toStrictEqual({
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '<0.035', // < 4%
        'cgm.timeInTargetPercentDelta': '>=-0.145', // > -15%
        includeNullDeltas: 'cgm.timeInTargetPercentDelta',
        'cgm.timeInAnyHighPercent': '>0.245', // >= 25%
      });
    });

    it('returns correct query args for VERY_HIGH category', () => {
      expect(defaultQuerySet.getQueryParams(VERY_HIGH)).toStrictEqual({
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '<0.035', // < 4%
        'cgm.timeInTargetPercentDelta': '>=-0.145', // > -15%
        includeNullDeltas: 'cgm.timeInTargetPercentDelta',
        'cgm.timeInAnyHighPercent': '<=0.245', // < 25%
        'cgm.timeInVeryHighPercent': '>0.045', // >= 5%
      });
    });

    it('returns correct query args for LOW_CGM_WEAR category', () => {
      expect(defaultQuerySet.getQueryParams(LOW_CGM_WEAR)).toStrictEqual({
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '<0.035', // < 4%
        'cgm.timeInTargetPercentDelta': '>=-0.145', // > -15%
        includeNullDeltas: 'cgm.timeInTargetPercentDelta',
        'cgm.timeInAnyHighPercent': '<=0.245', // < 25%
        'cgm.timeInVeryHighPercent': '<=0.045', // < 5%
        'cgm.timeCGMUsePercent': '<0.695', // < 70%
      });
    });

    it('returns correct query args for TARGET category', () => {
      expect(defaultQuerySet.getQueryParams(TARGET)).toStrictEqual({
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '<0.035', // < 4%
        'cgm.timeInTargetPercentDelta': '>=-0.145', // > -15%
        includeNullDeltas: 'cgm.timeInTargetPercentDelta',
        'cgm.timeInAnyHighPercent': '<=0.245', // < 25%
        'cgm.timeInVeryHighPercent': '<=0.045', // < 5%
        'cgm.timeCGMUsePercent': '>=0.695', // >= 70%
      });
    });
  });

  describe('summaryPeriod1DayQuerySet', () => {
    it('returns correct query args for DEFAULT category', () => {
      expect(summaryPeriod1DayQuerySet.getQueryParams(DEFAULT)).toStrictEqual({});
    });

    it('returns correct query args for LOW_CGM_WEAR category', () => {
      expect(summaryPeriod1DayQuerySet.getQueryParams(LOW_CGM_WEAR)).toStrictEqual({
        'cgm.timeCGMUsePercent': '<0.695', // < 70%
      });
    });

    it('returns correct query args for VERY_LOW category', () => {
      expect(summaryPeriod1DayQuerySet.getQueryParams(VERY_LOW)).toStrictEqual({
        'cgm.timeCGMUsePercent': '>=0.695', // >= 70%
        'cgm.timeInVeryLowPercent': '>0.005', // >= 1%
      });
    });

    it('returns correct query args for ANY_LOW category', () => {
      expect(summaryPeriod1DayQuerySet.getQueryParams(ANY_LOW)).toStrictEqual({
        'cgm.timeCGMUsePercent': '>=0.695', // >= 70%
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '>=0.035', // >= 4%
      });
    });

    it('returns correct query args for DROP_IN_TIR category', () => {
      expect(summaryPeriod1DayQuerySet.getQueryParams(DROP_IN_TIR)).toStrictEqual({
        'cgm.timeCGMUsePercent': '>=0.695', // >= 70%
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '<0.035', // < 4%
        'cgm.timeInTargetPercentDelta': '<-0.145', // <= -15%
      });
    });

    it('returns correct query args for ANY_HIGH category', () => {
      expect(summaryPeriod1DayQuerySet.getQueryParams(ANY_HIGH)).toStrictEqual({
        'cgm.timeCGMUsePercent': '>=0.695', // >= 70%
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '<0.035', // < 4%
        'cgm.timeInTargetPercentDelta': '>=-0.145', // > -15%
        includeNullDeltas: 'cgm.timeInTargetPercentDelta',
        'cgm.timeInAnyHighPercent': '>0.245', // >= 25%
      });
    });

    it('returns correct query args for VERY_HIGH category', () => {
      expect(summaryPeriod1DayQuerySet.getQueryParams(VERY_HIGH)).toStrictEqual({
        'cgm.timeCGMUsePercent': '>=0.695', // >= 70%
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '<0.035', // < 4%
        'cgm.timeInTargetPercentDelta': '>=-0.145', // > -15%
        includeNullDeltas: 'cgm.timeInTargetPercentDelta',
        'cgm.timeInAnyHighPercent': '<=0.245', // < 25%
        'cgm.timeInVeryHighPercent': '>0.045', // >= 5%
      });
    });

    it('returns correct query args for TARGET category', () => {
      expect(summaryPeriod1DayQuerySet.getQueryParams(TARGET)).toStrictEqual({
        'cgm.timeCGMUsePercent': '>=0.695', // >= 70%
        'cgm.timeInVeryLowPercent': '<=0.005', // < 1%
        'cgm.timeInAnyLowPercent': '<0.035', // < 4%
        'cgm.timeInTargetPercentDelta': '>=-0.145', // > -15%
        includeNullDeltas: 'cgm.timeInTargetPercentDelta',
        'cgm.timeInAnyHighPercent': '<=0.245', // < 25%
        'cgm.timeInVeryHighPercent': '<=0.045', // < 5%
      });
    });
  });
});
