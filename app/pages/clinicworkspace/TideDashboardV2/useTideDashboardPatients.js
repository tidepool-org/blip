import { useSelector } from 'react-redux';
import { useGetTideDashboardPatientsQuery } from './tideDashboardApi';
import useDerivedDataRecencyEndpoints from './useDerivedDataRecencyEndpoints';

const LIMIT = 12;

const useTideDashboardPatients = (opts = {}) => {
  const { categoryOverride = null } = opts;

  const selectedClinicId = useSelector(state => state.blip.selectedClinicId);
  const category = useSelector(state => state.blip.tideDashboard.category);
  const offset = useSelector(state => state.blip.tideDashboard.offset);
  const patientTags = useSelector(state => state.blip.tideDashboardFilters.patientTags);
  const clinicSites = useSelector(state => state.blip.tideDashboardFilters.clinicSites);
  const summaryPeriod = useSelector(state => state.blip.tideDashboardFilters.summaryPeriod);
  const [lastDataFrom, lastDataTo] = useDerivedDataRecencyEndpoints();

  return useGetTideDashboardPatientsQuery(
    {
      clinicId: selectedClinicId,
      offset,
      category: categoryOverride || category,
      summaryPeriod,
      lastDataTo,
      lastDataFrom,
      tags: patientTags,
      sites: clinicSites,
      limit: LIMIT,
    },
    { skip: !selectedClinicId || !category }
  );
};

export { LIMIT };
export default useTideDashboardPatients;
