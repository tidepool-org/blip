/*
 * == BSD2 LICENSE ==
 * Copyright (c) 2015, Tidepool Project
 *
 * This program is free software; you can redistribute it and/or modify it under
 * the terms of the associated License, which is identical to the BSD 2-Clause
 * License as published by the Open Source Initiative at opensource.org.
 *
 * This program is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
 * FOR A PARTICULAR PURPOSE. See the License for more details.
 *
 * You should have received a copy of the License along with this program; if
 * not, you can obtain one from Tidepool Project at tidepool.org.
 * == BSD2 LICENSE ==
 */
import { combineReducers } from 'redux';

import working from './working';
import pdf from './pdf';
import data from './data';
import patientListFilters from './patientListFilters';
import tideDashboard from '../../pages/clinicworkspace/TideDashboardV2/tideDashboardSlice';
import tideDashboardFilters from '../../pages/clinicworkspace/TideDashboardV2/tideDashboardFiltersSlice';
import isFiltersHydrated from './isFiltersHydratedSlice';
import connectionIssues from '../../pages/clinicworkspace/ConnectionIssues/connectionIssuesSlice';
import connectionIssuesFilters from '../../pages/clinicworkspace/ConnectionIssues/connectionIssuesFiltersSlice';

import {
  bgPrefs,
  currentPatientInViewId,
  isLoggedIn,
  loggedInUserId,
  targetUserId,
  prescriptions,
  devices,
  consents,
  consentRecords,
  messageThread,
  notification,
  passwordResetConfirmed,
  membersOfTargetCareTeam,
  membershipInOtherCareTeams,
  permissionsOfMembersInTargetCareTeam,
  membershipPermissionsInOtherCareTeams,
  allUsersMap,
  pendingSentInvites,
  pendingReceivedInvites,
  resentEmailVerification,
  sentEmailVerification,
  showingWelcomeMessage,
  timePrefs,
  signupKey,
  dataSources,
  authorizedDataSource,
  justConnectedDataSourceProviderName,
  smartCorrelationId,
  smartOnFhirData,
  clinics,
  selectedClinicId,
  pendingSentClinicianInvites,
  pendingReceivedClinicianInvites,
  clinicFlowActive,
  keycloakConfig,
  tideDashboardPatients,
  rpmReportPatients,
  ssoEnabledDisplay,
  pendoData,
  clinicMRNsForPatientFormValidation,
} from './misc';

export default combineReducers({
  bgPrefs,
  currentPatientInViewId,
  isLoggedIn,
  loggedInUserId,
  targetUserId,
  prescriptions,
  devices,
  consents,
  consentRecords,
  messageThread,
  notification,
  passwordResetConfirmed,
  membersOfTargetCareTeam,
  membershipInOtherCareTeams,
  permissionsOfMembersInTargetCareTeam,
  membershipPermissionsInOtherCareTeams,
  allUsersMap,
  pendingSentInvites,
  pendingReceivedInvites,
  resentEmailVerification,
  sentEmailVerification,
  showingWelcomeMessage,
  timePrefs,
  signupKey,
  dataSources,
  authorizedDataSource,
  justConnectedDataSourceProviderName,
  smartCorrelationId,
  smartOnFhirData,
  clinics,
  selectedClinicId,
  pendingSentClinicianInvites,
  pendingReceivedClinicianInvites,
  clinicFlowActive,
  keycloakConfig,
  tideDashboardPatients,
  rpmReportPatients,
  ssoEnabledDisplay,
  pdf,
  data,
  working,
  pendoData,
  clinicMRNsForPatientFormValidation,
  patientListFilters,
  tideDashboard,
  tideDashboardFilters,
  isFiltersHydrated,
  connectionIssues,
  connectionIssuesFilters,
});
