import { RTKQueryApi } from '../../../redux/api/baseApi';
import { defaultQuerySet, summaryPeriod1DayQuerySet } from './CGMExclusionQuerySets';
import { CATEGORY } from './tideDashboardSlice';

const { VERY_LOW, ANY_LOW, DROP_IN_TIR, ANY_HIGH, VERY_HIGH, LOW_CGM_WEAR, TARGET } = CATEGORY;

export const getCGMExclusionQuerySet = (summaryPeriod) => {
  if (summaryPeriod === '1d') {
    return summaryPeriod1DayQuerySet;
  }

  return defaultQuerySet;
};

export const getDefaultSort = (category) => {
  switch(category) {
    case VERY_LOW: return '-timeInVeryLowPercent';
    case ANY_LOW: return '-timeInAnyLowPercent';
    case DROP_IN_TIR: return '+timeInTargetPercentDelta';
    case ANY_HIGH: return '-timeInAnyHighPercent';
    case VERY_HIGH: return '-timeInVeryHighPercent';
    case LOW_CGM_WEAR: return '+timeCGMUsePercent';
    case TARGET: return '-timeInTargetPercent';
    default: return '+fullName';
  }
};

export const buildGetTideDashboardPatientsParams = (
  offset,
  limit,
  category,
  summaryPeriod,
  lastDataFrom,
  lastDataTo,
  tags = [],
  sites = []
) => {
  const formattedTags = tags?.length > 0 ? tags.join(',') : undefined;
  const formattedSites = sites?.length > 0 ? sites.join(',') : undefined;

  const sort = getDefaultSort(category);
  const querySet = getCGMExclusionQuerySet(summaryPeriod);
  const cgmQueryParams = querySet.getQueryParams(category);

  return {
    offset,
    limit,
    period: summaryPeriod,
    'cgm.lastDataTo': lastDataTo,
    'cgm.lastDataFrom': lastDataFrom,
    tags: formattedTags,
    sites: formattedSites,
    omitNonStandardRanges: true,
    sort: sort,
    sortType: 'cgm',
    ...cgmQueryParams,
  };
};

export const tagTypes = {
  TIDE_DASHBOARD_PATIENTS: 'TIDE_DASHBOARD_PATIENTS',
};

const { TIDE_DASHBOARD_PATIENTS } = tagTypes;

RTKQueryApi.enhanceEndpoints({
  addTagTypes: [TIDE_DASHBOARD_PATIENTS],
});

const tideDashboardApi = RTKQueryApi.injectEndpoints({
  endpoints: (builder) => ({
    getTideDashboardPatients: builder.query({
      query: ({ clinicId, offset, limit, category, summaryPeriod, lastDataFrom, lastDataTo, tags, sites }) => {
        const params = buildGetTideDashboardPatientsParams(offset, limit, category, summaryPeriod, lastDataFrom, lastDataTo, tags, sites);

        return {
          url: `/clinics/${clinicId}/patients`,
          params,
        };
      },
      transformResponse: (response, _meta, arg) => ({
        ...response,
        category: arg.category,
        offset: arg.offset,
        summaryPeriod: arg.summaryPeriod,
      }),
      providesTags: [TIDE_DASHBOARD_PATIENTS],
    }),
  }),
});

export const {
  useGetTideDashboardPatientsQuery,
} = tideDashboardApi;
