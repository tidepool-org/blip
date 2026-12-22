/* global jest */
/* global expect */
/* global describe */
/* global afterEach */
/* global it */
/* global beforeEach */
/* global before */
/* global after */

import React from 'react';
import { Provider } from 'react-redux';
import { renderHook } from '@testing-library/react-hooks/dom';
import _ from 'lodash';
import { thunk } from 'redux-thunk';
import configureStore from 'redux-mock-store';
import { utils as vizUtils } from '@tidepool/viz';
import Plotly from 'plotly.js-basic-dist-min';

import useAgpCGM from '@app/components/PatientDrawer/useAgpCGM';
import * as actions from '@app/redux/actions';

const mockStore = configureStore([thunk]);

jest.mock('@app/redux/actions', () => ({
  worker: {
    removeGeneratedPDFS: jest.fn(),
    dataWorkerRemoveDataRequest: jest.fn(),
    generatePDFRequest: jest.fn(),
  },
  async: {
    fetchPatientData: jest.fn(),
  },
  sync: {
    generateAGPImagesSuccess: jest.fn(),
  },
}));

jest.mock('plotly.js-basic-dist-min', () => ({
  toImage: jest.fn(),
}));

// The hook mounts correctly without mocking Viz, but we do it in order to mock up
// generateAGPFigureDefinitions specifically and to test that it gets called
jest.mock('@tidepool/viz', () => ({
  ...jest.requireActual('@tidepool/viz'),
  utils: {
    ...jest.requireActual('@tidepool/viz').utils,
    agp: {
    ...jest.requireActual('@tidepool/viz').utils.agp,
    generateAGPFigureDefinitions: jest.fn(),
  },
  },
}));

const idleWorkingState = {
  inProgress: false,
  completed: null,
  notification: null,
};

const inProgressWorkingState = {
  inProgress: true,
  completed: null,
  notification: null,
};

const working = {
  removingGeneratedPDFS: idleWorkingState,
  removingData: idleWorkingState,
  fetchingPatientData: idleWorkingState,
  generatingPDF: idleWorkingState,
};

describe('useAgpCGM', () => {
  const getWrapper = (store) => ({ children }) => <Provider store={store}>{children}</Provider>;

  const patient = { id: 'patient-1', fullName: 'Naoya Inoue' };
  const api = { foo: 'bar' };

  actions.worker.removeGeneratedPDFS.mockReturnValue({ type: 'MOCK_ACTION' });
  actions.worker.dataWorkerRemoveDataRequest.mockReturnValue({ type: 'MOCK_ACTION' });
  actions.worker.generatePDFRequest.mockReturnValue({ type: 'MOCK_ACTION' });
  actions.async.fetchPatientData.mockReturnValue({ type: 'MOCK_ACTION' });
  actions.sync.generateAGPImagesSuccess.mockReturnValue({ type: 'MOCK_ACTION' });
  vizUtils.agp.generateAGPFigureDefinitions.mockReturnValue([]);

  // The latest cgm reading is on Oct 20 at 3:23 PM, so the AGP covers Oct 6, 4:00 PM - Oct 20, 4:00 PM
  // and the previous period starts on Sep 22 at 4:00 PM
  const metaData = {
    patientId: 'patient-1',
    latestTimeZone: { name: 'UTC' },
    latestDatumByType: { cbg: { normalTime: Date.parse('2025-10-20T15:23:00.000Z') } },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('When another patients data is in state', () => {
    const state = {
      blip: {
        working,
        data: { metaData: { patientId: 'patient-2' } },
        pdf: { opts: { patient: { id: 'patient-2' } } },
        selectedClinicId: 'clinic-1',
        clinics: { 'clinic-1': { patients: { 'patient-1': { fullName: 'Naoya Inoue' } } } },
      },
    };

    const store = mockStore(state);
    const wrapper = getWrapper(store);

    it('returns correct status and begins state cleanup', () => {
      const { result } = renderHook(() => useAgpCGM(api, patient), { wrapper });

      expect(actions.worker.removeGeneratedPDFS).toHaveBeenCalledTimes(1);
      expect(actions.worker.dataWorkerRemoveDataRequest).toHaveBeenCalledTimes(1);
      expect(result.current).toStrictEqual({ status: 'INITIALIZED', svgDataURLS: null, agpCGM: null, offsetAgpCGM: null });
    });
  });

  describe('When another patients pdf is in state', () => {
    const state = {
      blip: {
        working,
        data: { metaData },
        pdf: { data: { agpCGM: { metaData: { patientId: 'patient-2' } } } },
        selectedClinicId: 'clinic-1',
        clinics: { 'clinic-1': { patients: { 'patient-1': { fullName: 'Naoya Inoue' } } } },
      },
    };

    const store = mockStore(state);
    const wrapper = getWrapper(store);

    it('returns correct status and begins state cleanup', () => {
      const { result } = renderHook(() => useAgpCGM(api, patientId), { wrapper });

      expect(actions.worker.removeGeneratedPDFS).toHaveBeenCalledTimes(1);
      expect(actions.worker.dataWorkerRemoveDataRequest).toHaveBeenCalledTimes(1);
      expect(result.current).toStrictEqual({ status: 'INITIALIZED', svgDataURLS: null, agpCGM: null, offsetAgpCGM: null });
    });
  });

  describe('When state is clear', () => {
    const state = {
      blip: {
        working,
        data: { metaData: {} },
        pdf: {},
        selectedClinicId: 'clinic-1',
        clinics: { 'clinic-1': { patients: { 'patient-1': { fullName: 'Naoya Inoue' } } } },
      },
    };

    const store = mockStore(state);
    const wrapper = getWrapper(store);

    it('returns correct status and begins patient fetch', () => {
      const { result } = renderHook(() => useAgpCGM(api, patient), { wrapper });

      expect(actions.async.fetchPatientData).toHaveBeenCalledTimes(1);
      expect(actions.async.fetchPatientData).toHaveBeenCalledWith(
        api,
        { forceDataWorkerAddDataRequest: true, useCache: false, syncTimePrefs: true, initial: true }, // the latest data
        patientId,
      );
      expect(result.current).toStrictEqual({ status: 'STATE_CLEARED', svgDataURLS: null, agpCGM: null, offsetAgpCGM: null });
    });
  });

  describe('When the latest data is loaded but does not reach the start of the previous period', () => {
    const state = {
      blip: {
        working,
        data: { metaData, fetchedUntil: '2025-10-01T00:00:00.000Z' },
        pdf: {},
        selectedClinicId: 'clinic-1',
        clinics: { 'clinic-1': { patients: { 'patient-1': { fullName: 'Naoya Inoue' } } } },
      },
    };

    const store = mockStore(state);
    const wrapper = getWrapper(store);

    it('returns correct status and fetches the earlier data', () => {
      const { result } = renderHook(() => useAgpCGM(api, patientId), { wrapper });

      expect(actions.async.fetchPatientData).toHaveBeenCalledTimes(1);
      expect(actions.async.fetchPatientData).toHaveBeenCalledWith(
        api,
        {
          forceDataWorkerAddDataRequest: true,
          useCache: false,
          syncTimePrefs: true,
          initial: false,
          startDate: '2025-09-22T16:00:00.000Z', // start of the previous period
          endDate: '2025-09-30T23:59:59.999Z', // up to the data already fetched
        },
        patientId,
      );
      expect(actions.worker.generatePDFRequest).not.toHaveBeenCalled();
      expect(result.current).toStrictEqual({ status: 'INITIAL_DATA_LOADED', svgDataURLS: null, agpCGM: null, offsetAgpCGM: null });
    });
  });

  describe('When patient is loaded into state', () => {
    const state = {
      blip: {
        working,
        data: { metaData, fetchedUntil: '2025-09-22T00:00:00.000Z' },
        pdf: {},
        selectedClinicId: 'clinic-1',
        clinics: { 'clinic-1': { patients: { 'patient-1': { fullName: 'Naoya Inoue' } } } },
      },
    };

    const store = mockStore(state);
    const wrapper = getWrapper(store);

    it('returns correct status and begins PDF generation', () => {
      const { result } = renderHook(() => useAgpCGM(api, patient), { wrapper });

      expect(actions.async.fetchPatientData).not.toHaveBeenCalled();
      expect(actions.worker.generatePDFRequest).toHaveBeenCalledTimes(1);
      expect(actions.worker.generatePDFRequest).toHaveBeenCalledWith(
        'combined',
        expect.objectContaining({
          agpCGM: expect.objectContaining({
            endpoints: [
              Date.parse('2025-10-06T16:00:00.000Z'),
              Date.parse('2025-10-20T16:00:00.000Z')
            ],
          }),
          offsetAgpCGM: expect.objectContaining({
            endpoints: [
              Date.parse('2025-09-22T16:00:00.000Z'),
              Date.parse('2025-10-06T16:00:00.000Z')
            ],
          }),
        }), // queries
        expect.objectContaining({ patient: { fullName: 'Naoya Inoue' } }), // pdf opts
        patientId,
      );
      expect(result.current).toStrictEqual({ status: 'PATIENT_LOADED', svgDataURLS: null, agpCGM: null, offsetAgpCGM: null });
    });
  });

  describe('When pdf has been loaded into state', () => {
    const state = {
      blip: {
        working,
        data: { metaData: { patientId: 'patient-1' } },
        pdf: {
          data: {
            agpCGM: { current: 'statistics_data_here' },
            offsetAgpCGM: { current: 'offset_statistics_data_here' },
          },
          opts: { patient: { id: 'patient-1' } },
        },
        selectedClinicId: 'clinic-1',
        clinics: { 'clinic-1': { patients: { 'patient-1': { fullName: 'Naoya Inoue' } } } },
      },
    };

    const store = mockStore(state);
    const wrapper = getWrapper(store);

    it('returns correct status and begins AGP image generation', () => {
      const { result } = renderHook(() => useAgpCGM(api, patient), { wrapper });

      expect(vizUtils.agp.generateAGPFigureDefinitions).toHaveBeenCalledTimes(1);
      expect(result.current).toStrictEqual({
        status: 'DATA_PROCESSED',
        svgDataURLS: undefined,
        agpCGM: { current: 'statistics_data_here' },
        offsetAgpCGM: { current: 'offset_statistics_data_here' },
      });
    });
  });

  describe('When svgs have been successfully generated', () => {
    const state = {
      blip: {
        working,
        data: { metaData: { patientId: 'patient-1' } },
        pdf: {
          data: {
            agpCGM: { current: 'statistics_data_here' },
            offsetAgpCGM: { current: 'offset_statistics_data_here' },
          },
          opts: {
            patient: { id: 'patient-1' },
            svgDataURLS: { agpCGM: { ambulatoryGlucoseProfile: 'data:image/svg..' } },
          },
        },
        selectedClinicId: 'clinic-1',
        clinics: { 'clinic-1': { patients: { 'patient-1': { fullName: 'Naoya Inoue' } } } },
      },
    };

    const store = mockStore(state);
    const wrapper = getWrapper(store);

    it('returns correct status and returns data', () => {
      const { result } = renderHook(() => useAgpCGM(api, patient), { wrapper });

      expect(result.current).toStrictEqual({
        status: 'SVGS_GENERATED',
        svgDataURLS: { agpCGM: { ambulatoryGlucoseProfile: 'data:image/svg..' } },
        agpCGM: { current: 'statistics_data_here' },
        offsetAgpCGM: { current: 'offset_statistics_data_here' },
      });
    });
  });
});
