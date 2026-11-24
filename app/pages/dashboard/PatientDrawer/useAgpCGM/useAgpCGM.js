import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as actions from '../../../../redux/actions';
import moment from 'moment';

import getOpts from './getOpts';
import getQueries from './getQueries';
import { cloneDeep } from 'lodash';
import { useGenerateAGPImages } from '../../../../core/agpUtils';

export const STATUS = {
  // States in order of happy path AGP generation sequence
  INITIALIZED:         'INITIALIZED',
  STATE_CLEARED:       'STATE_CLEARED',
  INITIAL_DATA_LOADED: 'INITIAL_DATA_LOADED',
  PATIENT_LOADED:      'PATIENT_LOADED',
  DATA_PROCESSED:      'DATA_PROCESSED',
  SVGS_GENERATED:      'SVGS_GENERATED',

  // Other states
  NO_PATIENT_DATA:   'NO_PATIENT_DATA',
  INSUFFICIENT_DATA: 'INSUFFICIENT_DATA',
};

// TODO: Revisit best way to listen for progress when we move away from blip.working
const inferLastCompletedStep = (requestId, patientId, data, pdf, hasFetchedAgpData) => {
  // If the outputted data for a step in the process exists, we infer that the step was successful.
  // We do the lookup in reverse order to return the LATEST completed step

  // Incorrect Patient --- (occurs when user switches patient partway through fetching)
  const pdfPatientId = pdf.data?.agpCGM?.metaData?.patientId;
  const hasOtherPdfInState = !!pdf.opts?.requestId && pdf.opts.requestId !== requestId;
  const hasOtherDataInState = !!data.metaData.patientId && data.metaData.patientId !== patientId;
  const hasOtherPatientPdfInState = !!pdfPatientId && pdfPatientId !== patientId;

  if (hasOtherPdfInState || hasOtherPatientPdfInState || hasOtherDataInState) return STATUS.INITIALIZED;

  // Insufficient Data States ---
  const hasNoPatientData    = data.metaData?.size === 0;
  const hasInsufficientData = !!pdf?.opts?.svgDataURLS && !pdf?.opts?.svgDataURLS.agpCGM;
  const hasNoCGMData        = !!pdf?.combined && !pdf?.data;

  if (hasNoPatientData)    return STATUS.NO_PATIENT_DATA;
  if (hasInsufficientData) return STATUS.INSUFFICIENT_DATA;
  if (hasNoCGMData)        return STATUS.INSUFFICIENT_DATA;

  // Happy Path States ---
  const hasImagesInState      = !!pdf?.opts?.svgDataURLS;
  const hasPDFDataInState     = !!pdf?.data;
  const hasInitialDataInState = !!data?.metaData?.patientId;
  const hasPatientInState     = hasInitialDataInState && hasFetchedAgpData;

  if (hasImagesInState)      return STATUS.SVGS_GENERATED;
  if (hasPDFDataInState)     return STATUS.DATA_PROCESSED;
  if (hasPatientInState)     return STATUS.PATIENT_LOADED;
  if (hasInitialDataInState) return STATUS.INITIAL_DATA_LOADED;

  return STATUS.STATE_CLEARED;
};

const getInitialFetchOpts = () => ({
  forceDataWorkerAddDataRequest: true,
  useCache: false,
  syncTimePrefs: true,
  initial: true,
});

const getEarlierFetchOpts = (startDate, fetchedUntil) => ({
  forceDataWorkerAddDataRequest: true,
  useCache: false,
  syncTimePrefs: true,
  initial: false,
  startDate: startDate,
  endDate: moment.utc(fetchedUntil).subtract(1, 'ms').toISOString(),
});

const DEFAULT_AGP_PERIOD_IN_DAYS = 14;

const useAgpCGM = (
  api,
  patientId,
  agpPeriodInDays = DEFAULT_AGP_PERIOD_IN_DAYS,
) => {
  const dispatch = useDispatch();
  const generateAGPImages = useGenerateAGPImages();
  const [requestId] = useState(crypto.randomUUID());

  const data   = useSelector(state => state.blip.data);
  const pdf    = useSelector(state => state.blip.pdf);
  const clinic = useSelector(state => state.blip.clinics[state.blip.selectedClinicId]);
  const clinicPatient = clinic?.patients?.[patientId];

  const isPatientLoaded = data?.metaData?.patientId === patientId;
  const opts = isPatientLoaded ? getOpts(requestId, data, agpPeriodInDays) : null;
  const startDate = opts && moment.utc(opts.offsetAgpCGM.endpoints[0]).toISOString();
  const hasFetchedAgpData = isPatientLoaded && data?.fetchedUntil <= startDate;

  const lastCompletedStep = inferLastCompletedStep(requestId, patientId, data, pdf, hasFetchedAgpData);

  useEffect(() => {
    // Whenever a step is successfully completed, this effect triggers the next step in the sequence.

    switch(lastCompletedStep) {
      case STATUS.INITIALIZED:
        dispatch(actions.worker.removeGeneratedPDFS());
        dispatch(actions.worker.dataWorkerRemoveDataRequest(null, patientId));
        break;

      case STATUS.STATE_CLEARED:
        const initialFetchOpts = getInitialFetchOpts();
        dispatch(actions.async.fetchPatientData(api, initialFetchOpts, patientId));
        break;

      case STATUS.INITIAL_DATA_LOADED:
        const earlierFetchOpts = getEarlierFetchOpts(startDate, data.fetchedUntil);
        dispatch(actions.async.fetchPatientData(api, earlierFetchOpts, patientId));
        break;

      case STATUS.PATIENT_LOADED:
        const queries = getQueries(data, clinicPatient, clinic, opts);
        const pdfOpts = { ...opts, patient: clinicPatient };
        dispatch(actions.worker.generatePDFRequest('combined', queries, pdfOpts, patientId));
        break;

      case STATUS.DATA_PROCESSED:
        generateAGPImages(pdf, ['agpCGM']);
        break;

      case STATUS.SVGS_GENERATED: // image generation complete, no further steps necessary
      default:
        break;
    }
  }, [lastCompletedStep]);

  useEffect(() => {
    // Clear state on component dismount

    return () => {
      dispatch(actions.worker.removeGeneratedPDFS());
      dispatch(actions.worker.dataWorkerRemoveDataRequest(null, patientId));
    };
  }, []);

  // Note: probably unnecessary; failsafe to ensure that data is being returned for correct patient
  const isCorrectPatientInState = pdf.opts?.patient?.id === patientId;

  return {
    status:       lastCompletedStep,
    svgDataURLS:  isCorrectPatientInState ? pdf.opts?.svgDataURLS : null,
    agpCGM:       isCorrectPatientInState ? cloneDeep(pdf.data?.agpCGM) : null,
    offsetAgpCGM: isCorrectPatientInState ? cloneDeep(pdf.data?.offsetAgpCGM) : null,
  };
};

export default useAgpCGM;
