import React, { useCallback, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import noop from 'lodash/noop';
import sortBy from 'lodash/sortBy';
import { Box, Flex, Text } from 'theme-ui';
import { colors as vizColors } from '@tidepool/viz';
import KeyboardArrowLeftIcon from '@material-ui/icons/KeyboardArrowLeft';
import KeyboardArrowDownIcon from '@material-ui/icons/KeyboardArrowDown';

import Table from '../../../../components/elements/Table';

import { PatientCell } from '../Cells';
import TagListCell from '../../components/TagListCell';

import {
  DexcomConnectionStatusCell,
  DaysSinceLastDataCell,
  PatientLastReviewedCell,
  MoreMenuCell,
  getDaysSinceLastData,
} from './Cells';

import EmptyContentNode from '../EmptyContentNode';
import useTideReportNoDataPatients from './useTideReportNoDataPatients';
import EditPatientDialogController from './EditPatientDialogController';
import DataConnectionsDialogController from './DataConnectionsDialogController';
import { useGetPatientFromClinicQuery } from './tideDashboardLegacyApi';
import Icon from '../../../../components/elements/Icon';
import useClinicMetricsPageName from '../../useClinicMetricsPageName';
import { trackMetric } from '../../../../core/metricUtils';

const usePatientFromClinic = (patientId) => {
  const selectedClinicId = useSelector(state => state.blip.selectedClinicId);

  const { currentData: patient } = useGetPatientFromClinicQuery(
    { clinicId: selectedClinicId, patientId },
    { skip: !selectedClinicId || !patientId }
  );

  return patient;
};

const containerProps = {
  sx: {
    containerType: 'inline-size',

    // Sort is fixed, so the header and sort label are not interactive
    '.MuiTableHead-root .MuiTableRow-root': { cursor: 'default' },
    '.MuiTableSortLabel-root': { cursor: 'default', interactivity: 'inert' },
  },
};

const DataIssues = ({ api }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const pageName = useClinicMetricsPageName();
  const timezoneName = useSelector(state => state.blip.timePrefs?.timezoneName);

  const { patients: noDataPatients } = useTideReportNoDataPatients();

  // Highest daysSinceLastData first, then by name; patients who never sent data go to end
  const patients = sortBy(noDataPatients, [
    p => (p.lastData ? -getDaysSinceLastData(p.lastData, timezoneName) : Infinity),
    p => p.fullName?.toLowerCase(),
  ]);

  const [activePatientId, setActivePatientId] = useState(null);
  const [isAccordionOpen, setIsAccordionOpen] = useState(false);
  const [isEditPatientDialogOpen, setIsEditPatientDialogOpen] = useState(false);
  const [isDataConnectionsModalOpen, setIsDataConnectionsModalOpen] = useState(false);

  const activePatient = usePatientFromClinic(activePatientId);

  const handleOpenEditPatientDialog = useCallback((patientId) => {
    setActivePatientId(patientId);
    setIsEditPatientDialogOpen(true);
  }, []);

  const handleOpenDataConnectionsModal = useCallback(patientId => {
    setActivePatientId(patientId);
    setIsDataConnectionsModalOpen(true);
  }, []);

  const handleClickRow = (patient) => {
    if (!patient.id) return;

    trackMetric('Selected PwD', { pageName });
    history.push(`/patients/${patient.id}/data/trends?dashboard=tide`);
  };

  const handleCloseModals = () => {
    setIsEditPatientDialogOpen(false);
    setIsDataConnectionsModalOpen(false);
    setActivePatientId(null);
  };

  const columns = useMemo(() => ([
    {
      title: t('Patient Details'),
      field: 'fullName',
      align: 'left',
      render: patient => <PatientCell patient={patient} showEmail={true} />,
    },
    {
      title: t('Dexcom Connection Status'),
      field: 'dexcomConnectionStatus',
      align: 'left',
      render: patient => <DexcomConnectionStatusCell patient={patient} onOpenDataConnectionsModal={handleOpenDataConnectionsModal} />,
    },
    {
      title: t('Days Since Last Data'),
      field: 'daysSinceLastData',
      align: 'center',
      sortable: true,
      render: patient => <DaysSinceLastDataCell patient={patient} />,
    },
    {
      title: t('Tags'),
      field: 'tags',
      align: 'left',
      render: patient => <TagListCell patient={patient} />,
    },
    {
      title: t('Last Reviewed'),
      field: 'lastReviewed',
      align: 'left',
      render: patient => <PatientLastReviewedCell patient={patient} />,
    },
    {
      title: '',
      field: 'moreMenu',
      align: 'center',
      render: patient => (
        <MoreMenuCell
          patient={patient}
          onOpenEditPatientDialog={handleOpenEditPatientDialog}
          onOpenDataConnectionsModal={handleOpenDataConnectionsModal}
        />
      ),
    },
  ]), [t, handleOpenEditPatientDialog, handleOpenDataConnectionsModal]);

  if (!patients?.length) return null;

  return (
    <Box id="tide-dashboard-data-issues" my={5}>
      <Flex
        tabIndex={0}
        role="button"
        aria-expanded={isAccordionOpen}
        onClick={() => setIsAccordionOpen(isOpen => !isOpen)}
        onKeyDown={evt => {
          if (evt.key === ' ' || evt.key === 'Enter') {
            evt.preventDefault();
            setIsAccordionOpen(isOpen => !isOpen);
          }
        }}
        className="data-issues-section-label"
        sx={{
          justifyContent: 'space-between',
          transition: 'all 0.2s ease',
          borderBottom: '1px solid',
          borderColor: isAccordionOpen ? vizColors.white : vizColors.gray10,
          padding: 3,
          color: vizColors.blueGray50,
          '&:hover': { cursor: 'pointer', borderColor: vizColors.gray30 },
        }}
      >
        <Text sx={{ fontSize: 2 }}>{t('Device Issues ({{count}})', { count: patients.length })}</Text>

        <Icon
          variant="static"
          icon={isAccordionOpen ? KeyboardArrowDownIcon : KeyboardArrowLeftIcon}
          label={isAccordionOpen ? t('Data Issues Close Icon') : t('Data Issues Open Icon')}
          title={isAccordionOpen ? t('Data Issues Close Icon') : t('Data Issues Open Icon')}
          sx={{ fontSize: 4 }}
        />
      </Flex>

      <Box sx={{
        display: 'grid',
        gridTemplateRows: isAccordionOpen ? 'minmax(0, 1fr)' : 'minmax(0, 0fr)',
        transition: 'grid-template-rows 0.5s ease',
      }}>
        <Box sx={{ minHeight: 0, overflow: 'hidden' }}>
          <Table
            id="tideDashboardDataIssuesTable"
            variant="condensed"
            label="tideDashboardDataIssuesTable"
            columns={columns}
            data={patients}
            emptyContentNode={<EmptyContentNode />}
            containerProps={containerProps}
            onClickRow={handleClickRow}
            onSort={noop} // disabled
            order="desc"
            orderBy="daysSinceLastData"
          />
        </Box>
      </Box>

      <EditPatientDialogController
        api={api}
        isOpen={isEditPatientDialogOpen}
        patient={activePatient}
        onClose={handleCloseModals}
      />

      <DataConnectionsDialogController
        isOpen={isDataConnectionsModalOpen}
        patient={activePatient}
        onClose={handleCloseModals}
      />
    </Box>
  );
};

export default DataIssues;
