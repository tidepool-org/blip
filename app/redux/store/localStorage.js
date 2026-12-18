import throttle from 'lodash/throttle';

// c.f. https://github.com/gaearon/todos/tree/03-persisting-state-to-local-storage
export const loadLocalState = (key = 'blipState') => {
  try {
    const serializedState = localStorage.getItem(key);
    if (serializedState === null) {
      return undefined;
    }
    return JSON.parse(serializedState);
  } catch (err) {
    return undefined;
  }
};

export const saveLocalState = (state, key = 'blipState') => {
  try {
    const serializedState = JSON.stringify(state);
    localStorage.setItem(key, serializedState);
  } catch (err) {
    console.error(err);
  }
};

export const getTideDashboardFiltersKey = (userId, clinicId) => {
  return `tideDashboardFilters/${userId}/${clinicId}`;
};

export const getConnectionIssuesFiltersKey = (userId, clinicId) => {
  return `connectionIssuesFilters/${userId}/${clinicId}`;
};

export const persistWorkspaceStateToLocalStorage = throttle(state => {
  const {
    selectedClinicId,
    loggedInUserId,
    isFiltersHydrated,
    tideDashboardFilters,
    connectionIssuesFilters,
  } = state.blip || {};

  saveLocalState({ selectedClinicId });

  if (loggedInUserId && selectedClinicId && isFiltersHydrated) {
    const tideDashboardFiltersKey = getTideDashboardFiltersKey(loggedInUserId, selectedClinicId);
    const connectionIssuesFiltersKey = getConnectionIssuesFiltersKey(loggedInUserId, selectedClinicId);

    saveLocalState(tideDashboardFilters, tideDashboardFiltersKey);
    saveLocalState(connectionIssuesFilters, connectionIssuesFiltersKey);
  }
}, 1000);
