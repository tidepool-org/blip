import React, { useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import DataConnectionsDialog from '../../../../components/datasources/DataConnectionsDialog';
import { RTKQueryApi } from '../../../../redux/api/baseApi';
import { closeModals } from '../connectionIssuesSlice';
import { tagTypes } from '../connectionIssuesApi';

const { CONNECTION_ISSUES_PATIENTS } = tagTypes;

const DataConnectionsDialogController = ({ patients }) => {
  const dispatch = useDispatch();

  const dataConnectionsModal = useSelector(state => state.blip.connectionIssues.dataConnectionsModal);
  const { patientId, isOpen } = dataConnectionsModal;

  const patient = patients.find(patient => patient.id === patientId);

  const handleClose = () => dispatch(closeModals());

  const handlePatientUpdated = useCallback(() => {
    dispatch(RTKQueryApi.util.invalidateTags([CONNECTION_ISSUES_PATIENTS]));
  }, [dispatch]);

  if (!isOpen || !patient) return null;

  return (
    <DataConnectionsDialog
      open={isOpen}
      patient={patient}
      onClose={handleClose}
      onPatientUpdated={handlePatientUpdated}
    />
  );
};

export default DataConnectionsDialogController;
