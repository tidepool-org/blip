import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useTranslation, withTranslation } from 'react-i18next';
import { Box, Text } from 'theme-ui';
import { MGDL_UNITS } from '../../../core/constants';

import PatientLastReviewedGenericAdapter from '../components/ReviewPatientToggle/PatientLastReviewedGenericAdapter';
import useClinicMetricsPageName from '../useClinicMetricsPageName';
import BgSummaryCell from '../../../components/clinic/BgSummaryCell';
import DeltaBar from '../../../components/elements/DeltaBar';
import utils from '../../../core/utils';
import { trackMetric } from '../../../core/metricUtils';

import isUndefined from 'lodash/isUndefined';

import PopoverMenu from '../../../components/elements/PopoverMenu';
import EditIcon from '@material-ui/icons/EditRounded';
import DataInIcon from '../../../core/icons/DataInIcon.svg';

import {
  setEditPatientDialogIsOpen,
  setEditPatientDialogPatientId,
  setDataConnectionsModalIsOpen,
  setDataConnectionsModalPatientId,
} from './tideDashboardSlice';

import { useFlags } from 'launchdarkly-react-client-sdk';
import { utils as vizUtils } from '@tidepool/viz';

const { formatStatsPercentage } = vizUtils.stat;

export const COMPACT = '@container (max-width: 1200px)';

export const PatientCell = ({ patient, showEmail = false }) => {
  const { t } = useTranslation();

  const { fullName, birthDate, mrn, email } = patient || {};

  return <Box sx={{ gap: 0, marginRight: -2, minHeight: '54px' }}>
    <Box sx={{ fontSize: 0, whiteSpace: 'nowrap', fontWeight: 'medium' }}>{fullName}</Box>
    <Box sx={{ fontSize: 0, whiteSpace: 'nowrap', fontStyle: 'italic' }}>
      {(showEmail && email) ? email : ''}
    </Box>
    <Box sx={{ fontSize: 0, whiteSpace: 'nowrap' }}>
      {birthDate ? `${t('DOB:')} ${birthDate}` : ''}
    </Box>
    <Box sx={{ fontSize: 0, whiteSpace: 'nowrap' }}>
      {mrn ? t('MRN: {{mrn}}', { mrn: mrn }) : ''}
    </Box>
  </Box>;
};

export const NumericTemplateCell = ({ value, isPercent = false }) => {
  if (!value) return <Text sx={{ fontWeight: 'normal' }}></Text>;

  return <Text sx={{ fontWeight: 'normal', whiteSpace: 'nowrap' }}>{value} {isPercent && '%'}</Text>;
};

export const AvgGlucoseHeader = withTranslation()(({ t }) => (
  <>
    <Box sx={{ [COMPACT]: { display: 'none' } }}>{t('Avg Glucose')}</Box>
    <Box sx={{ display: 'none', [COMPACT]: { display: 'block' } }}>{t('Avg Gluc.')}</Box>
  </>
));

export const AvgGlucoseCell = ({ patient, summaryPeriod }) => {
  const selectedClinicId = useSelector((state) => state.blip.selectedClinicId);
  const clinic = useSelector(state => state.blip.clinics?.[selectedClinicId]);
  const clinicBgUnits = clinic?.preferredBgUnits || MGDL_UNITS;

  const rawValue = patient?.summary?.cgmStats?.periods?.[summaryPeriod]?.averageGlucoseMmol;
  const value = clinicBgUnits === MGDL_UNITS
    ? utils.translateBg(rawValue, MGDL_UNITS)
    : utils.formatDecimal(rawValue, 1); // MMOLL_UNITS

  return <NumericTemplateCell value={value} />;
};

export const TimeInRangePercentBarChartCell = ({ patient, summaryPeriod }) => {
  const selectedClinicId = useSelector(state => state.blip.selectedClinicId);
  const clinic = useSelector(state => state.blip.clinics?.[selectedClinicId]);
  const clinicBgUnits = clinic?.preferredBgUnits || MGDL_UNITS;

  const { showExtremeHigh } = useFlags();

  return <BgSummaryCell
    id={patient?.id}
    summary={patient?.summary?.cgmStats?.periods?.[summaryPeriod]}
    config={patient?.summary?.cgmStats?.config}
    activeSummaryPeriod={summaryPeriod}
    glycemicRanges={patient?.glycemicRanges}
    clinicBgUnits={clinicBgUnits}
    showExtremeHigh={showExtremeHigh || false}
  />;
};

export const TimeInTargetPercentCell = ({ patient, summaryPeriod }) => {
  const rawValue = patient?.summary?.cgmStats?.periods?.[summaryPeriod]?.timeInTargetPercent;
  let value = utils.formatDecimal(rawValue * 100, 0);

  if (isUndefined(rawValue)) value = '';

  return <NumericTemplateCell value={value} isPercent />;
};

export const TimeInVeryLowPercentCell = ({ patient, summaryPeriod }) => {
  const rawValue = patient?.summary?.cgmStats?.periods?.[summaryPeriod]?.timeInVeryLowPercent;
  const value = formatStatsPercentage(rawValue, { showLessThanOne: true });

  return <NumericTemplateCell value={value} isPercent />;
};

export const TimeInAnyLowPercentCell = ({ patient, summaryPeriod }) => {
  const rawValue = patient?.summary?.cgmStats?.periods?.[summaryPeriod]?.timeInAnyLowPercent;
  const value = utils.formatDecimal(rawValue * 100, 0);

  return <NumericTemplateCell value={value} isPercent />;
};

export const TimeInVeryHighPercentCell = ({ patient, summaryPeriod }) => {
  const rawValue = patient?.summary?.cgmStats?.periods?.[summaryPeriod]?.timeInVeryHighPercent;
  const value = utils.formatDecimal(rawValue * 100, 0);

  return <NumericTemplateCell value={value} isPercent />;
};

export const TimeInAnyHighPercentCell = ({ patient, summaryPeriod }) => {
  const rawValue = patient?.summary?.cgmStats?.periods?.[summaryPeriod]?.timeInAnyHighPercent;
  const value = utils.formatDecimal(rawValue * 100, 0);

  return <NumericTemplateCell value={value} isPercent />;
};

export const GMICell = ({ patient, summaryPeriod }) => {
  let value = patient?.summary?.cgmStats?.periods?.[summaryPeriod]?.glucoseManagementIndicator;

  if (!['14d', '30d'].includes(summaryPeriod)) {
    value = undefined;
  }

  return <NumericTemplateCell value={value} isPercent />;
};

export const CGMUseCell = ({ patient, summaryPeriod }) => {
  const rawValue = patient?.summary?.cgmStats?.periods?.[summaryPeriod]?.timeCGMUsePercent;
  const value = utils.formatDecimal(rawValue * 100, 0);

  return <NumericTemplateCell value={value} isPercent/>;
};

export const ChangeTIRHeader = withTranslation()(({ t }) => (
  <>
    <Box sx={{ [COMPACT]: { display: 'none' } }}>{t('% Change in TIR')}</Box>
    <Box sx={{ display: 'none', [COMPACT]: { display: 'block' } }}>{t('% Δ TIR')}</Box>
  </>
));

export const ChangeTIRCell = ({ patient, summaryPeriod }) => {
  const rawValue = patient?.summary?.cgmStats?.periods?.[summaryPeriod]?.timeInTargetPercentDelta;

  if (!rawValue) return <Text sx={{ fontWeight: 'medium' }}>-</Text>;

  const value = utils.formatDecimal(rawValue * 100, 0);

  return <Box>
    <DeltaBar
      sx={{ fontWeight: 'medium' }}
      delta={value}
      max={30}
    />
  </Box>;
};

export const MoreMenuHeader = () => {
  const { t } = useTranslation();

  return <Box aria-label={t('More Options')}></Box>;
};

export const MoreMenuCell = ({ patient }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const clinicId = useSelector(state => state.blip.selectedClinicId);
  const pageName = useClinicMetricsPageName();
  const source = 'action menu';

  const handleOpenEditPatientDialog = () => {
    trackMetric('Clinic - Edit patient', { clinicId, pageName, source });
    dispatch(setEditPatientDialogIsOpen(true));
    dispatch(setEditPatientDialogPatientId(patient.id));
  };

  const handleOpenDataConnectionsModal = () => {
    trackMetric('Clinic - Edit patient data connections', { clinicId, pageName, source });
    dispatch(setDataConnectionsModalIsOpen(true));
    dispatch(setDataConnectionsModalPatientId(patient.id));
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
      }]}
      sx={{ position: 'relative', left: '-2px' }}
    />
  );
};

export const PatientLastReviewedCell = ({ patient }) => {
  return <Box onClick={event => event.stopPropagation()}>
    <PatientLastReviewedGenericAdapter patient={patient} />
  </Box>;
};

export default {
  PatientCell,
  NumericTemplateCell,
  AvgGlucoseCell,
  TimeInRangePercentBarChartCell,
  TimeInVeryLowPercentCell,
  ChangeTIRCell,
  GMICell,
  CGMUseCell,
  PatientLastReviewedCell,
};
