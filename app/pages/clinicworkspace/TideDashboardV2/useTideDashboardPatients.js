import { useSelector } from 'react-redux';
import { useGetTideDashboardPatientsQuery } from './tideDashboardApi';
import useDerivedDataRecencyEndpoints from './useDerivedDataRecencyEndpoints';

const LIMIT = 12;

const useTideDashboardPatients = (opts = {}) => {
  const {
    categoryOverride = null,
    offsetOverride = null,
  } = opts;

  const selectedClinicId = useSelector(state => state.blip.selectedClinicId);
  const category = useSelector(state => state.blip.tideDashboard.category);
  const offset = useSelector(state => state.blip.tideDashboard.offset);
  const patientTags = useSelector(state => state.blip.tideDashboardFilters.patientTags);
  const clinicSites = useSelector(state => state.blip.tideDashboardFilters.clinicSites);
  const summaryPeriod = useSelector(state => state.blip.tideDashboardFilters.summaryPeriod);
  const [lastDataFrom, lastDataTo] = useDerivedDataRecencyEndpoints();

  const categoryArg = categoryOverride ?? category;
  const offsetArg = offsetOverride ?? offset;

  return useGetTideDashboardPatientsQuery(
    {
      clinicId: selectedClinicId,
      category: categoryArg,
      offset: offsetArg,
      summaryPeriod,
      lastDataTo,
      lastDataFrom,
      tags: patientTags,
      sites: clinicSites,
      limit: LIMIT,
    },
    { skip: !selectedClinicId || !categoryArg }
  );
};

export { LIMIT };
export default useTideDashboardPatients;
