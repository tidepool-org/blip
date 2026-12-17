import { buildGetTideDashboardPatientsParams, getCGMExclusionQuerySet } from '@app/pages/clinicworkspace/TideDashboardV2/tideDashboardApi';
import { defaultQuerySet, summaryPeriod1DayQuerySet } from '@app/pages/clinicworkspace/TideDashboardV2/CGMExclusionQuerySets';
import { CATEGORY } from '@app/pages/clinicworkspace/TideDashboardV2/tideDashboardSlice';

describe ('tideDashboardApi', () => {
  describe('getCGMExclusionQuerySet', () => {
    it('returns the 24h query set for the 1d summary period', () => {
      expect(getCGMExclusionQuerySet('1d')).toBe(summaryPeriod1DayQuerySet);
    });

    it('returns the default query set for every other summary period', () => {
      expect(getCGMExclusionQuerySet('7d')).toBe(defaultQuerySet);
      expect(getCGMExclusionQuerySet('14d')).toBe(defaultQuerySet);
      expect(getCGMExclusionQuerySet('30d')).toBe(defaultQuerySet);
      expect(getCGMExclusionQuerySet(undefined)).toBe(defaultQuerySet);
    });
  });

  describe('buildGetTideDashboardPatientsParams', () => {
    it('joins tags and sites into comma-separated params', () => {
      expect(buildGetTideDashboardPatientsParams(
        50,                      // offset
        10,                      // limit
        CATEGORY.ANY_LOW,        // category
        '14d',                   // summaryPeriod
        '2025-05-15T00:00:00Z',  // lastDataFrom
        '2025-05-29T00:00:00Z',  // lastDataTo
        ['tagId1', 'tagId2'],    // tags
        ['siteId1', 'siteId2'],  // sites
      )).toStrictEqual({
        offset: 50,
        limit: 10,
        period: '14d',
        'cgm.lastDataFrom': '2025-05-15T00:00:00Z',
        'cgm.lastDataTo': '2025-05-29T00:00:00Z',
        tags: 'tagId1,tagId2',
        sites: 'siteId1,siteId2',
        omitNonStandardRanges: true,
        'cgm.timeInAnyLowPercent': '>=0.035',
        'cgm.timeInVeryLowPercent': '<=0.005',
        sort: '-timeInAnyLowPercent',
        sortType: 'cgm',
      });
    });

    it('omits tags and sites when no filters are applied', () => {
      expect(buildGetTideDashboardPatientsParams(
        0,                       // offset
        10,                      // limit
        CATEGORY.ANY_LOW,        // category
        '14d',                   // summaryPeriod
        '2025-05-15T00:00:00Z',  // lastDataFrom
        '2025-05-29T00:00:00Z',  // lastDataTo
        [],                      // tags
        [],                      // sites
      )).toStrictEqual({
        offset: 0,
        limit: 10,
        period: '14d',
        'cgm.lastDataFrom': '2025-05-15T00:00:00Z',
        'cgm.lastDataTo': '2025-05-29T00:00:00Z',
        tags: undefined,
        sites: undefined,
        omitNonStandardRanges: true,
        'cgm.timeInAnyLowPercent': '>=0.035',
        'cgm.timeInVeryLowPercent': '<=0.005',
        sort: '-timeInAnyLowPercent',
        sortType: 'cgm',
      });
    });

    it('queries low CGM wear without negations for the 1d summary period', () => {
      expect(buildGetTideDashboardPatientsParams(
        0,                       // offset
        10,                      // limit
        CATEGORY.LOW_CGM_WEAR,   // category
        '1d',                    // summaryPeriod
        '2025-05-28T00:00:00Z',  // lastDataFrom
        '2025-05-29T00:00:00Z',  // lastDataTo
        [],                      // tags
        [],                      // sites
      )).toStrictEqual({
        offset: 0,
        limit: 10,
        period: '1d',
        'cgm.lastDataFrom': '2025-05-28T00:00:00Z',
        'cgm.lastDataTo': '2025-05-29T00:00:00Z',
        tags: undefined,
        sites: undefined,
        omitNonStandardRanges: true,
        'cgm.timeCGMUsePercent': '<0.695', // < 70%
        sort: '+timeCGMUsePercent',
        sortType: 'cgm',
      });
    });
  });
});
