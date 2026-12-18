import React from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Text, Flex } from 'theme-ui';
import { providers, getCurrentDataSourceForProvider } from '../../../components/datasources/DataConnections';
import { colors as vizColors } from '@tidepool/viz';
import { useDispatch, useSelector } from 'react-redux';
import ErrorRoundedIcon from '@material-ui/icons/ErrorRounded';
import EditIcon from '@material-ui/icons/EditRounded';
import VisibilityOffIcon from '@material-ui/icons/VisibilityOff';
import VisibilityIcon from '@material-ui/icons/Visibility';
import DataInIcon from '../../../core/icons/DataInIcon.svg';
import Icon from '../../../components/elements/Icon';
import { getDaysAgo } from './helpers';
import useClinicMetricsPageName from '../useClinicMetricsPageName';
import { trackMetric } from '../../../core/metricUtils';

import { ISSUE_TYPE, useSetConnectionIssueHiddenMutation } from './connectionIssuesApi';
const { STALE_DATA, DISCONNECTED, ERROR, EXPIRED_INVITE, STALE_INVITE } = ISSUE_TYPE;

import {
  setDataConnectionsModalIsOpen,
  setDataConnectionsModalPatientId,
  setEditPatientDialogIsOpen,
  setEditPatientDialogPatientId,
} from './connectionIssuesSlice';

import PopoverMenu from '../../../components/elements/PopoverMenu';
import LastContact from './LastContact';

export const PatientCell = ({ patient }) => {
  const { t } = useTranslation();

  const { fullName, birthDate, mrn } = patient || {};

  return <Box sx={{ gap: 0, marginRight: -2 }}>
    <Box sx={{ fontSize: 0, whiteSpace: 'nowrap', fontWeight: 'medium' }}>{fullName}</Box>
    <Box sx={{ fontSize: 0, whiteSpace: 'nowrap' }}>{t('DOB:')} {birthDate}</Box>
    <Box sx={{ minHeight: '18px', fontSize: 0, whiteSpace: 'nowrap' }}>
      {mrn ? t('MRN: {{mrn}}', { mrn: mrn }) : ''}
    </Box>
  </Box>;
};

export const DeviceNameCell = ({ patient }) => {
  const { t } = useTranslation();
  const { connectionIssueSource } = patient;

  if (connectionIssueSource === 'deviceNonSpecificInvitation') {
    return <Box sx={{ color: vizColors.gray30, fontSize: 0, fontStyle: 'italic' }}>
      <Text sx={{ display: 'block' }}>{t('No device connection yet')}</Text>
      <Text sx={{ display: 'block' }}>{t('Account invite sent')}</Text>
    </Box>;
  }

  const displayName = providers[connectionIssueSource]?.displayName ?? '-';

  return <Box>
    <Text sx={{ display: 'block', fontSize: 0, fontWeight: 'medium' }}>{displayName}</Text>
  </Box>;
};

export const ConnectionStatusCell = ({ patient }) => {
  const { t } = useTranslation();
  const connectionIssue = patient?.connectionIssue;

  if (!connectionIssue) return null;

  const connectionStatus = (() => {
    switch(connectionIssue.cause) {
      case STALE_DATA: return t('Stale Data');
      case DISCONNECTED: return t('Patient Disconnected');
      case ERROR: return t('Error Connecting');
      case EXPIRED_INVITE: return t('Invite Expired');
      case STALE_INVITE: return t('Invite Sent');
    }

    return null;
  })();

  return (
    <Flex className='device-issues-connection-status-cell'>
      <Flex
        className='device-issues-connection-status-pill'
        px={2} py={1} sx={{
        backgroundColor: vizColors.gold05,
        borderRadius: 4,
        alignItems: 'center',
      }}>
          <Icon label="warning" icon={ErrorRoundedIcon} sx={{ fontSize: 1, color: vizColors.gold50 }} mr={1} />
          <Text sx={{ fontSize: 0, color: vizColors.gold50, fontWeight: 'medium', whiteSpace: 'nowrap' }}>
            {connectionStatus || ''}
          </Text>
      </Flex>
    </Flex>
  );
};

export const StatusSummaryCell = ({ patient }) => {
  const { t } = useTranslation();
  const { connectionIssueSource, connectionIssue } = patient || {};

  if (!connectionIssue?.cause) return null;

  let label;
  let color;

  switch(connectionIssue.cause) {
    case STALE_DATA: {
      const dataSource = getCurrentDataSourceForProvider(patient, connectionIssueSource);
      const effectiveTime = dataSource?.latestDataTime;
      const daysAgo = getDaysAgo(effectiveTime);

      label = daysAgo === null ? '-' : t('Last data sync {{daysAgo}} days ago', { daysAgo });
      color = vizColors.red50;
      break;
    }

    case DISCONNECTED: {
      const dataSource = getCurrentDataSourceForProvider(patient, connectionIssueSource);
      const effectiveTime = dataSource?.modifiedTime;
      const daysAgo = getDaysAgo(effectiveTime);

      label = daysAgo === null ? '-' : t('Disconnected {{daysAgo}} days ago', { daysAgo });
      color = vizColors.red50;
      break;
    }

    case ERROR: {
      const dataSource = getCurrentDataSourceForProvider(patient, connectionIssueSource);
      const effectiveTime = dataSource?.modifiedTime;
      const daysAgo = getDaysAgo(effectiveTime);

      label = daysAgo === null ? '-' : t('Connection Error {{daysAgo}} days ago', { daysAgo });
      color = vizColors.gold50;
      break;
    }

    case EXPIRED_INVITE: {
      const providerId = patient.connectionIssueSource;
      const lastInvitedAt = patient?.connectionRequests?.[providerId]?.[0]?.createdTime;
      const daysAgo = getDaysAgo(lastInvitedAt);

      label = daysAgo === null ? '-' : t('Invited {{daysAgo}} days ago', { daysAgo });
      color = vizColors.red50;
      break;
    }

    case STALE_INVITE: {
      const providerId = patient.connectionIssueSource;
      const lastInvitedAt = patient?.connectionRequests?.[providerId]?.[0]?.createdTime;
      const daysAgo = getDaysAgo(lastInvitedAt);

      label = daysAgo === null ? '-' : t('Invited {{daysAgo}} days ago', { daysAgo });
      color = vizColors.gold50;
      break;
    }

    default:
      return null;
  }

  return <Box sx={{ color, fontSize: 0, fontWeight: 'medium' }}>
    <Text sx={{ display: 'block' }}>{label}</Text>
  </Box>;
};

export const LastContactCell = ({ patient }) => {

  return <Box sx={{ minWidth: 130 }}>
    <LastContact patient={patient} />
  </Box>;
};

export const MoreMenuCell = ({ patient }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const clinicId = useSelector(state => state.blip.selectedClinicId);
  const pageName = useClinicMetricsPageName();

  const [setConnectionIssueHidden] = useSetConnectionIssueHiddenMutation();

  const hidden = patient?.connectionIssue?.hidden ?? false;

  const handleOpenEditPatientDialog = () => {
    trackMetric('Clinic - Edit patient', { clinicId, pageName, source: 'action menu' });
    dispatch(setEditPatientDialogIsOpen(true));
    dispatch(setEditPatientDialogPatientId(patient.id));
  };

  const handleOpenDataConnectionsModal = () => {
    trackMetric('Clinic - Edit patient data connections', { clinicId, pageName, source: 'action menu' });
    dispatch(setDataConnectionsModalIsOpen(true));
    dispatch(setDataConnectionsModalPatientId(patient.id));
  };

  const handleToggleHidden = () => {
    const newValue = !hidden;
    setConnectionIssueHidden({ clinicId, patientId: patient.id, hidden: newValue });
  };

  return (
    <PopoverMenu
      id={`action-menu-${patient?.id}`}
      data-testid={`action-menu-${patient?.id}-icon`}
      items={[{
        icon: EditIcon,
        iconLabel: t('Edit Patient Details'),
        iconPosition: 'left',
        id: `edit-${patient?.id}`,
        variant: 'actionListItem',
        onClick: (_popupState) => {
          _popupState.close();
          handleOpenEditPatientDialog();
        },
        text: t('Edit Patient Details'),
      }, {
        iconSrc: DataInIcon,
        iconLabel: t('Manage Device Connections'),
        iconPosition: 'left',
        id: `edit-data-connections-${patient?.id}`,
        variant: 'actionListItem',
        onClick: (_popupState) => {
          _popupState.close();
          handleOpenDataConnectionsModal();
        },
        text: t('Manage Device Connections'),
      }, {
        icon: hidden ? VisibilityIcon : VisibilityOffIcon,
        iconLabel: hidden ? t('Unhide Issue') : t('Hide Issue'),
        iconPosition: 'left',
        id: `hide-unhide-${patient?.id}`,
        variant: 'actionListItem',
        onClick: (_popupState) => {
          _popupState.close();
          handleToggleHidden();
        },
        text: hidden ? t('Unhide Issue') : t('Hide Issue'),
      }]}
      sx={{ position: 'relative', left: '-2px' }}
    />
  );
};

export default {
  PatientCell,
  DeviceNameCell,
  StatusSummaryCell,
  MoreMenuCell,
};
