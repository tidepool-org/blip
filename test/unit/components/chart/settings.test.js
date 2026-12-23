/* global chai */
/* global context */
/* global describe */
/* global sinon */
/* global it */
/* global before */
/* global beforeEach */
/* global after */
/* global afterEach */

import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import _ from 'lodash';
import Settings from '../../../../app/components/chart/settings';
import { useGetLatestDatumTimeByUploadQuery } from '../../../../app/redux/features/latestDatum/latestDatumApi';
import { MGDL_UNITS } from '../../../../app/core/constants';
import i18next from '../../../../app/core/language';
import api from '../../../../app/core/api';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import { thunk } from 'redux-thunk';
import moment from 'moment-timezone';

import { ToastProvider } from '../../../../app/providers/ToastProvider.js';
import DataConnectionsDialog from '../../../../app/components/datasources/DataConnectionsDialog.js';
import DataConnections, { availableProviders, getActiveProviders } from '../../../../app/components/datasources/DataConnections.js';
const expect = chai.expect;
const mockStore = configureStore([thunk]);
const activeProviders = getActiveProviders();

function normalizeSelector(selector) {
  if (typeof selector !== 'string') {
    return selector;
  }

  if (selector.startsWith('RadioGroup')) {
    return selector.replace('RadioGroup', '');
  }

  if (selector.startsWith('Dialog#')) {
    const dialogId = selector.replace('Dialog#', '');
    return `#${dialogId}[role="presentation"]`;
  }

  if (selector.startsWith('Dialog')) {
    return '[role="dialog"]';
  }

  if (selector === 'Radio') {
    return 'label';
  }

  return selector;
}

function createCollection(nodes = []) {
  const safeNodes = nodes.filter(Boolean);

  return {
    length: safeNodes.length,
    hostNodes() {
      return this;
    },
    at(index) {
      return createCollection([safeNodes[index]]);
    },
    text() {
      return safeNodes.map(node => node.textContent || '').join('');
    },
    find(selector) {
      const normalizedSelector = normalizeSelector(selector);
      const foundNodes = safeNodes.flatMap(node => {
        const matchingSelf = node.matches?.(normalizedSelector) ? [node] : [];
        return matchingSelf.concat(Array.from(node.querySelectorAll(normalizedSelector)));
      });
      return createCollection(foundNodes);
    },
    simulate(eventName, eventData = {}) {
      safeNodes.forEach(node => {
        if (eventName === 'click') {
          fireEvent.click(node, eventData);
          return;
        }

        if (eventName === 'change') {
          if (node.type === 'radio' || node.type === 'checkbox') {
            const targetName = eventData?.target?.name;
            const targetValue = eventData?.target?.value;

            if (targetName && targetValue !== undefined) {
              const escapedValue = typeof CSS !== 'undefined' && CSS.escape
                ? CSS.escape(String(targetValue))
                : String(targetValue).replace(/[\[\]\\"]/g, '\\$&');
              const matchingInput = document.body.querySelector(`input[name="${targetName}"][value="${escapedValue}"]`);

              if (matchingInput) {
                fireEvent.change(matchingInput, {
                  target: {
                    name: targetName,
                    value: targetValue,
                  },
                });
                return;
              }
            }

            if (eventData?.target) {
              fireEvent.change(node, eventData);
            } else {
              fireEvent.click(node, eventData);
            }
            return;
          }

          fireEvent.change(node, eventData);
          return;
        }

        if (fireEvent[eventName]) {
          fireEvent[eventName](node, eventData);
        }
      });
    },
  };
}

function renderWithCompat(ui, options = {}) {
  const renderResult = render(ui, {
    wrapper: options.wrappingComponent,
  });

  return {
    ...renderResult,
    find(selector) {
      if (selector === Settings) {
        return createCollection(renderResult.container.firstChild ? [renderResult.container.firstChild] : []);
      }

      const normalizedSelector = normalizeSelector(selector);
      return createCollection(Array.from(document.body.querySelectorAll(normalizedSelector)));
    },
    update() {},
  };
}

let pumpSettingsContainerProps = [];

function mockPumpSettingsContainer(props) {
  pumpSettingsContainerProps.push(props);

  const { copySettingsClicked, toggleSettingsSection, view } = props;

  return (
    <div className="pump-settings-container">
      <button
        type='button'
        className="btn-copy-settings"
        onClick={copySettingsClicked}
      >
        Copy Settings
      </button>
      <button
        type='button'
        className="btn-toggle-settings"
        onClick={() => {
          toggleSettingsSection('animas', 'basal1');
        }}
      >
        {view === 'display' ? 'Hide Settings' : 'Show Settings'}
      </button>
    </div>
  );
}

var mockUseHistory = jest.fn();
var mockUseParams = jest.fn(() => ({ id: '1234-abcd' }));

jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return {
    ...actual,
    useHistory: () => mockUseHistory(),
    useParams: () => mockUseParams(),
  };
});

jest.mock('../../../../app/redux/features/latestDatum/latestDatumApi');

jest.mock('@tidepool/viz', () => {
  const actual = jest.requireActual('@tidepool/viz');
  return {
    ...actual,
    containers: {
      ...actual.containers,
      PumpSettingsContainer: mockPumpSettingsContainer,
    },
  };
});

describe('Settings', () => {
  let wrapper;
  let props;
  let clock;
  let latestDatumTimes;

  const bgPrefs = {
    bgClasses: {
      'very-low': {
        boundary: 60,
      },
      low: {
        boundary: 80,
      },
      target: {
        boundary: 180,
      },
      high: {
        boundary: 200,
      },
      'very-high': {
        boundary: 300,
      },
    },
    bgUnits: MGDL_UNITS,
  };

  const patient = {
    emails: ['user@example.com'],
    userid: 'userId123',
    username: 'user@example.com',
    profile: {
      fullName: 'Example User',
      clinic: {
        role: 'clinic_manager',
      },
      patient: {
        foo: 'bar',
      },
    },
  };

  const baseProps = {
    chartPrefs: {
      settings: {
        animas: {
          basal1: true,
        },
      },
    },
    data: {
      query: { chartType: 'settings' },
      bgPrefs,
      timePrefs: {
        timezoneAware: false,
        timezoneName: 'US/Pacific',
      },
      data: {
        combined: [
          {
            type: 'pumpSettings',
            normalTime: '2023-01-01T00:00:00Z',
            source: 'source1',
            id: 'id1',
          },
        ],
      },
    },
    printReady: false,
    trackMetric: sinon.stub(),
    updateChartPrefs: sinon.stub(),
    pdf: {},
    t: i18next.t.bind(i18next),
    onClickRefresh: sinon.stub(),
    onClickNoDataRefresh: sinon.stub(),
    onSwitchToDaily: sinon.stub(),
    onSwitchToSettings: sinon.stub(),
    onSwitchToBgLog: sinon.stub(),
    patient,
    uploadUrl: '',
  };

  before(() => {
    props = _.merge({}, baseProps);
    mockUseHistory.mockReturnValue({
      location: { query: {}, pathname: '/settings' },
      replace: sinon.stub(),
    });

    clock = sinon.useFakeTimers();
  });

  beforeEach(() => {
    pumpSettingsContainerProps = [];

    mockUseHistory.mockReturnValue({
      location: { query: {}, pathname: '/settings' },
      replace: sinon.stub(),
    });

    latestDatumTimes = {};
    useGetLatestDatumTimeByUploadQuery.mockClear();
    useGetLatestDatumTimeByUploadQuery.mockImplementation((args, opts) => ({
      currentData: opts?.skip ? undefined : latestDatumTimes[args.uploadId],
    }));
  });

  after(() => {
    clock.uninstall();
  });

  afterEach(() => {
    baseProps.trackMetric.reset();
    baseProps.updateChartPrefs.reset();
    baseProps.onClickRefresh.reset();
    baseProps.onClickNoDataRefresh.reset();
    baseProps.onSwitchToDaily.reset();
    baseProps.onSwitchToSettings.reset();
    baseProps.onSwitchToBgLog.reset();
    clock.reset();
    cleanup();
  });

  const defaultState = {
    blip: {
      allUsersMap: {
        userId123: patient,
      },
      loggedInUserId: 'userId123',
      settings: {
        bgUnits: 'mgdl',
        bgUnitsDisplay: 'mg/dl',
        units: 'mgdl',
        unitsDisplay: 'mg/dl',
        timezoneName: 'US/Pacific',
        timezoneAware: false,
        timezoneOffset: -480,
        timezoneDisplay: '(GMT-08:00) Pacific Time (US & Canada)',
      },
      data: {
        metaData: {
          devices: [
            {
              id: 'source1-id',
              deviceName: 'Tandem t:slim X2',
              label: 'Tandem 1002717 (Control-IQ)',
              serialNumber: '1234',
            },
            {
              id: 'source2-id',
              label: 'Medtronic MM1780',
              serialNumber: '5678',
            },
          ],
        },
      },
    },

    charts: {
      chartPrefs: {
        settings: {
          animas: {
            basal1: true,
          },
          touched: true,
        },
      },
    },
  };

  const store = mockStore(defaultState);

  // Data overrides default to the settings query results unless a test sets its own query
  const settingsElement = (customProps = {}, state) => {
    const data = customProps.data && { query: { chartType: 'settings' }, ...customProps.data };

    return (
      <Provider store={state ? mockStore(state) : store}>
        <Settings {...props} {...customProps} {...(data && { data })} />
      </Provider>
    );
  };

  const mountWrapper = (customProps, state) => {
    wrapper = renderWithCompat(settingsElement(customProps, state));
  };

  describe('render', () => {
    it('should render without problems', () => {
      mountWrapper();
      expect(wrapper.find(Settings)).to.have.length(1);
      expect(wrapper.find('#tidelineMain')).to.have.length(1);
    });

    it('should render with missing data message when no pumpSettings data supplied', () => {
      const props = {
        chartPrefs: {},
        data: {
          query: { chartType: 'settings' },
          bgPrefs,
          timePrefs: {
            timezoneAware: false,
            timezoneName: 'US/Pacific',
          },
        },
        onClickRefresh: sinon.spy(),
        onClickNoDataRefresh: sinon.spy(),
        onSwitchToDaily: sinon.spy(),
        onSwitchToSettings: sinon.spy(),
        onSwitchToBgLog: sinon.spy(),
        patient,
        trackMetric: sinon.spy(),
        uploadUrl: '',
        pdf: {
          url: 'blobURL',
        },
      };
      const settingsElem = React.createElement(Settings, props);
      const elem = renderWithCompat(<Provider store={store}>{settingsElem}</Provider>);
      expect(elem).to.be.ok;
      const x = elem.find('.patient-data-message');
      expect(x).to.be.ok;
    });

    it('should have a refresh button which should call onClickRefresh when clicked', () => {
      const props = {
        chartPrefs: {},
        data: {
          bgPrefs,
          timePrefs: {
            timezoneAware: false,
            timezoneName: 'US/Pacific',
          },
        },
        onClickRefresh: sinon.spy(),
        onClickNoDataRefresh: sinon.spy(),
        onSwitchToDaily: sinon.spy(),
        onSwitchToSettings: sinon.spy(),
        onSwitchToBgLog: sinon.spy(),
        patient,
        trackMetric: sinon.spy(),
        uploadUrl: '',
        pdf: {
          url: 'blobURL',
        },
      };
      const settingsElem = React.createElement(Settings, props);
      const elem = renderWithCompat(<Provider store={store}>{settingsElem}</Provider>);
      const refreshButton = elem.find('.btn-refresh').hostNodes();

      expect(props.onClickRefresh.callCount).to.equal(0);
      refreshButton.simulate('click');
      expect(props.onClickRefresh.callCount).to.equal(1);
    });

    it('should have a print button and icon and call onClickPrint when clicked', () => {
      const props = _.merge({}, baseProps, {
        chartPrefs: {},
        data: {
          bgPrefs,
          timePrefs: {
            timezoneAware: false,
            timezoneName: 'US/Pacific',
          },
        },
        onClickPrint: sinon.spy(),
        patient,
      });

      const settingsElem = React.createElement(Settings, props);
      const elem = renderWithCompat(<Provider store={store}>{settingsElem}</Provider>);
      const printLink = elem.find('.printview-print-icon');

      expect(printLink).to.be.ok;

      expect(props.onClickPrint.callCount).to.equal(0);
      printLink.simulate('click');
      expect(props.onClickPrint.callCount).to.equal(1);
    });
  });

  describe('toggleSettingsSection', () => {
    it('should update the toggle state of a section in chartPrefs state and set touched state to `true`', () => {
      mountWrapper({
        data: {
          data: {
            combined: [
              {
                type: 'pumpSettings',
                normalTime: moment('2023-01-02T00:00:00Z').valueOf(),
                source: 'source1',
                id: 'id1',
              },
              {
                type: 'pumpSettings',
                normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
                source: 'source2',
                id: 'id2',
              },
            ],
          },
          timePrefs: { timezoneName: 'UTC' },
        },
      });
      const toggleSettingsButton = wrapper.find('.btn-toggle-settings');
      toggleSettingsButton.simulate('click');
      sinon.assert.callCount(baseProps.updateChartPrefs, 1);
      sinon.assert.calledWith(
        baseProps.updateChartPrefs,
        {
          ...baseProps.chartPrefs,
          settings: {
            animas: { basal1: false },
            touched: true,
          },
        },
        false
      );
    });
  });

  describe('handleCopySettingsClicked', () => {
    it('should track metric with source param when called', () => {
      mountWrapper({
        data: {
          data: {
            combined: [
              {
                type: 'pumpSettings',
                normalTime: moment('2023-01-02T00:00:00Z').valueOf(),
                source: 'source1',
                id: 'id1',
              },
              {
                type: 'pumpSettings',
                normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
                source: 'source2',
                id: 'id2',
              },
            ],
          },
          timePrefs: { timezoneName: 'UTC' },
        },
      });
      const copySettingsButton = wrapper.find('.btn-copy-settings');
      copySettingsButton.simulate('click');
      sinon.assert.callCount(baseProps.trackMetric, 1);
      sinon.assert.calledWith(baseProps.trackMetric, 'Clicked Copy Settings', {
        source: 'Device Settings',
      });
    });
  });

  describe('copy-as-text props forwarded to PumpSettingsContainer', () => {
    const settingsData = {
      data: {
        combined: [
          {
            type: 'pumpSettings',
            normalTime: '2023-01-01T00:00:00Z',
            source: 'source1',
            id: 'id1',
          },
        ],
      },
      timePrefs: { timezoneName: 'UTC' },
    };

    const metaData = {
      devices: [{ id: 'source1-id', deviceName: 'Tandem t:slim X2' }],
      matchedDevices: { 'source1-id': true },
    };

    const containerProps = () => _.last(pumpSettingsContainerProps);

    it('should pass copyAsTextMetadata through unchanged', () => {
      const copyAsTextMetadata = {
        diagnosisTypeLabel: 'Type 1 diabetes',
        patientTags: [{ id: 'tag1', name: 'Tag 1' }],
        sites: [{ id: 'site1', name: 'Site 1' }],
      };

      mountWrapper({ copyAsTextMetadata, data: settingsData });

      expect(containerProps().copyAsTextMetadata).to.eql(copyAsTextMetadata);
    });

    it('should pass the patient prop through, including the merged mrn', () => {
      const patientWithMrn = _.merge({}, patient, {
        profile: { patient: { mrn: 'mrn123' } },
      });

      mountWrapper({ patient: patientWithMrn, data: settingsData });

      expect(containerProps().patient).to.eql(patientWithMrn);
      expect(containerProps().patient.profile.patient.mrn).to.equal('mrn123');
    });

    it('should map data.metaData onto the metaData prop', () => {
      mountWrapper({ data: { ...settingsData, metaData } });

      expect(containerProps().metaData).to.eql(metaData);
    });

    it('should pass an empty object as metaData when data carries none', () => {
      mountWrapper({ data: settingsData });

      expect(containerProps().metaData).to.eql({});
    });
  });

  it('renders the chart when settings are selected', () => {
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: '2023-01-01T00:00:00Z',
              source: 'source1',
              id: 'id1',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    expect(wrapper.find('.pump-settings-container').length).to.equal(1);
  });

  it('hides device settings selection UI when no sources are available', () => {
    mountWrapper({
      data: {
        data: {
          combined: [],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    clock.tick(0);
    wrapper.update();
    const deviceSettingsSelection = wrapper.find('#device-settings-selection').hostNodes();
    expect(deviceSettingsSelection).to.have.lengthOf(0);
  });

  it('hides device settings selection UI when no settings are available', () => {
    mountWrapper({
      data: {
        data: {
          combined: [],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const deviceSettingsSelection = wrapper.find('#device-settings-selection').hostNodes();
    expect(deviceSettingsSelection).to.have.lengthOf(0);
  });

  it('calls trackMetric when device selection popover is opened', () => {
    mountWrapper();
    wrapper.find('button#device-selection').simulate('click');
    expect(props.trackMetric.calledWith('Settings - Device selection open')).to
      .be.true;
  });

  it('calls trackMetric when settings selection popover is opened', () => {
    mountWrapper();
    wrapper.find('button#settings-selection').simulate('click');
    expect(props.trackMetric.calledWith('Settings - Settings selection open'))
      .to.be.true;
  });

  it('calls trackMetric when device selection is applied', () => {
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-02T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source2',
              id: 'id2',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });

    wrapper.find('button#device-selection').simulate('click');
    const deviceInputs = Array.from(document.body.querySelectorAll('input[name="device"]'));
    const nextDevice = _.find(deviceInputs, input => !input.checked) || deviceInputs[0];
    fireEvent.click(nextDevice);
    wrapper.find('button#apply-device-selection').simulate('click');
    expect(props.trackMetric.calledWith('Settings - Device selection apply')).to
      .be.true;
  });

  it('calls trackMetric when settings selection is applied', () => {
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-02T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-02-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id3',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source2',
              id: 'id2',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });

    wrapper.find('button#settings-selection').simulate('click');
    const settingsInputs = Array.from(document.body.querySelectorAll('input[name="settings"]'));
    const nextSettings = _.find(settingsInputs, input => !input.checked) || settingsInputs[0];
    fireEvent.click(nextSettings);
    wrapper.find('button#apply-settings-selection').simulate('click');
    expect(props.trackMetric.calledWith('Settings - Settings selection apply'))
      .to.be.true;
  });

  it('generates device selection options correctly with a single entry from a single source', () => {
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source1',
              deviceSerialNumber: '1234',
              id: 'id1',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const deviceRadioGroup = wrapper.find('RadioGroup#device');
    const radioOptions = deviceRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(1);
    expect(radioOptions.at(0).text()).to.equal('Tandem t:slim X2 (Serial #: 1234)');
  });

  it('generates device selection options correctly with multiple entries from a single source', () => {
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
              deviceSerialNumber: '1234',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-02T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id2',
              deviceSerialNumber: '1234',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const deviceRadioGroup = wrapper.find('RadioGroup#device');
    const radioOptions = deviceRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(1);
    expect(radioOptions.at(0).text()).to.equal('Tandem t:slim X2 (Serial #: 1234)');
  });

  it('generates device selection options correctly with multiple sources with multiple entries', () => {
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
              deviceSerialNumber: '1234',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-02T00:00:00Z').valueOf(),
              source: 'source2',
              id: 'id2',
              deviceSerialNumber: '5678',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const deviceRadioGroup = wrapper.find('RadioGroup#device');
    const radioOptions = deviceRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(2);
    expect(radioOptions.at(0).text()).to.equal('Medtronic MM1780 (Serial #: 5678)');
    expect(radioOptions.at(1).text()).to.equal('Tandem t:slim X2 (Serial #: 1234)');
  });

  it('omits device serial number from device selection options when not available', () => {
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const deviceRadioGroup = wrapper.find('RadioGroup#device');
    const radioOptions = deviceRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(1);
    expect(radioOptions.at(0).text()).to.equal('source1');
  });

  it('discards settings from "unspecified data source" when generating device selection options', () => {
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'Unspecified Data Source',
              id: 'id1',
              deviceSerialNumber: '1234',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    let deviceRadioGroup = wrapper.find('RadioGroup#device');
    let radioOptions = deviceRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(0);

    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'Unspecified Data Source',
              id: 'id1',
              deviceSerialNumber: '1234',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-02T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id2',
              deviceSerialNumber: '1234',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    deviceRadioGroup = wrapper.find('RadioGroup#device');
    radioOptions = deviceRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(1);
    expect(radioOptions.at(0).text()).to.equal('Tandem t:slim X2 (Serial #: 1234)');
  });

  describe('device selection with multiple pump serials', () => {
    const pumpSettings = (id, source, deviceSerialNumber, date) => ({
      type: 'pumpSettings',
      normalTime: moment(`${date}T00:00:00Z`).valueOf(),
      source,
      deviceSerialNumber,
      id,
    });

    const mountWithSettings = (combined, state) => mountWrapper({
      data: { data: { combined }, timePrefs: { timezoneName: 'UTC' } },
    }, state);

    const deviceOptions = () => wrapper.find('RadioGroup#device').find('Radio');
    const settingsIds = () => _.map(document.body.querySelectorAll('input[name="settings"]'), 'value');

    it('lists each Tandem pump serial as its own device option', () => {
      mountWithSettings([
        pumpSettings('a1', 'Tandem', '1234', '2024-10-01'),
        pumpSettings('b1', 'Tandem', '9876', '2024-11-01'),
      ]);

      expect(deviceOptions()).to.have.lengthOf(2);

      _.forEach(['9876', '1234'], (serial, index) => {
        const text = deviceOptions().at(index).text();
        expect(text.endsWith(`(Serial #: ${serial})`)).to.be.true;
        expect(text.match(/Serial #:/g)).to.have.lengthOf(1);
      });
    });

    it('shows the selected Tandem pump\'s own settings and history', () => {
      mountWithSettings([
        pumpSettings('a1', 'Tandem', '1234', '2024-09-01'),
        pumpSettings('b1', 'Tandem', '9876', '2024-09-15'),
        pumpSettings('b2', 'Tandem', '9876', '2024-10-01'),
        pumpSettings('a2', 'Tandem', '1234', '2024-11-01'),
      ]);

      expect(_.last(pumpSettingsContainerProps).pumpSettings.id).to.equal('a2');
      expect(settingsIds()).to.eql(['a2', 'a1']);

      wrapper.find('button#device-selection').simulate('click');
      fireEvent.click(document.body.querySelector('input[name="device"][value="Tandem:9876"]'));
      wrapper.find('button#apply-device-selection').simulate('click');

      expect(_.last(pumpSettingsContainerProps).pumpSettings.id).to.equal('b2');
      expect(settingsIds()).to.eql(['b2', 'b1']);
    });

    it('keeps Tandem settings with one serial, or no known serial, as a single option', () => {
      mountWithSettings([
        pumpSettings('a1', 'Tandem', '1234', '2024-10-01'),
        pumpSettings('a2', 'Tandem', '1234', '2024-11-01'),
      ]);
      expect(deviceOptions()).to.have.lengthOf(1);

      cleanup();
      mountWithSettings([
        pumpSettings('c1', 'Tandem', undefined, '2024-10-01'),
        pumpSettings('c2', 'Tandem', 'Unknown', '2024-11-01'),
      ]);
      expect(deviceOptions()).to.have.lengthOf(1);
    });

    it('names a pump uploaded by USB and by Tandem account from the device its newest settings came from', () => {
      const usbDevice = { id: 'tandemCIQ1234', deviceName: 'Tandem t:slim X2', serialNumber: '1234' };
      const cloudDevice = { ...usbDevice, id: 'tandemCIQcloud:1234', fromTandemAccount: true };
      const settingsFrom = (device, id, date) => ({ ...pumpSettings(id, 'Tandem', '1234', date), deviceId: device.id });

      _.forEach([[usbDevice, cloudDevice], [cloudDevice, usbDevice]], (metaDataDevices) => {
        _.forEach([
          [cloudDevice, usbDevice, 'Tandem t:slim X2 (Serial #: 1234)'],
          [usbDevice, cloudDevice, 'Tandem t:slim X2 (from Tandem Account) (Serial #: 1234)'],
        ], ([olderDevice, newerDevice, expectedName]) => {
          cleanup();
          mountWithSettings([
            settingsFrom(olderDevice, 'older', '2024-10-01'),
            settingsFrom(newerDevice, 'newer', '2024-11-01'),
          ], _.set(_.cloneDeep(defaultState), 'blip.data.metaData.devices', metaDataDevices));

          expect(deviceOptions()).to.have.lengthOf(1);
          expect(deviceOptions().at(0).text()).to.equal(expectedName);
        });
      });
    });

    it('keeps a non-Tandem source with two serials as a single option', () => {
      mountWithSettings([
        pumpSettings('m1', 'Medtronic', '5678', '2024-10-01'),
        pumpSettings('m2', 'Medtronic', '1111', '2024-11-01'),
      ]);

      expect(deviceOptions()).to.have.lengthOf(1);
    });
  });

  it('generates settings selection options correctly with a single entry from a single source', () => {
    clock.jump(new Date('2023-01-02T00:00:00Z').getTime());
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const settingsRadioGroup = wrapper.find('RadioGroup#settings');
    const radioOptions = settingsRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(1);
    expect(radioOptions.at(0).text()).to.equal(
      'Jan 01, 2023 (Last Upload Date)'
    );
  });

  it('generates settings selection options correctly with multiple entries from a single source', () => {
    clock.jump(new Date('2023-01-03T00:00:00Z').getTime());
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-02T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id2',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const settingsRadioGroup = wrapper.find('RadioGroup#settings');
    const radioOptions = settingsRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(2);
    expect(radioOptions.at(0).text()).to.equal(
      'Jan 02, 2023 (Last Upload Date)'
    );
    expect(radioOptions.at(1).text()).to.equal(
      'Jan 01, 2023 - Jan 02, 2023 : Active for 1 day'
    );
  });

  it('generates settings selection options correctly with multiple sources with multiple entries', () => {
    clock.jump(new Date('2023-01-05T00:00:00Z').getTime());
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source2',
              id: 'id2',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-03T00:00:00Z').valueOf(),
              source: 'source2',
              id: 'id3',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const settingsRadioGroup = wrapper.find('RadioGroup#settings');
    const radioOptions = settingsRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(2);
    expect(radioOptions.at(0).text()).to.equal(
      'Jan 03, 2023 (Last Upload Date)'
    );
    expect(radioOptions.at(1).text()).to.equal(
      'Jan 01, 2023 - Jan 03, 2023 : Active for 2 days'
    );
  });

  it('formats duration correctly for very short periods in settings selection options', () => {
    clock.jump(new Date('2023-01-03T00:00:00Z').getTime());
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T20:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-02T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id2',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const settingsRadioGroup = wrapper.find('RadioGroup#settings');
    const radioOptions = settingsRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(2);
    expect(radioOptions.at(0).text()).to.equal(
      'Jan 02, 2023 (Last Upload Date)'
    );
    expect(radioOptions.at(1).text()).to.equal(
      'Jan 01, 2023 - Jan 02, 2023 : Active for <1 day'
    );
  });

  it('formats duration correctly for longer periods in settings selection options', () => {
    clock.jump(new Date('2023-04-01T00:00:00Z').getTime());
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-01-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-02-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id2',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2022-11-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id3',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-03-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id4',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const settingsRadioGroup = wrapper.find('RadioGroup#settings');
    const radioOptions = settingsRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(4);
    expect(radioOptions.at(0).text()).to.equal(
      'Mar 01, 2023 (Last Upload Date)'
    );
    expect(radioOptions.at(1).text()).to.equal(
      'Feb 01, 2023 - Mar 01, 2023 : Active for 28 days'
    );
    expect(radioOptions.at(2).text()).to.equal(
      'Jan 01, 2023 - Feb 01, 2023 : Active for 31 days'
    );
    expect(radioOptions.at(3).text()).to.equal(
      'Nov 01, 2022 - Jan 01, 2023 : Active for >2 months'
    );
  });

  it('formats duration correctly for very long periods in settings selection options', () => {
    clock.jump(new Date('2024-03-01T00:00:00Z').getTime());
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2022-12-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-12-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id2',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2021-06-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id3',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2018-01-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id4',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2024-02-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id5',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const settingsRadioGroup = wrapper.find('RadioGroup#settings');
    const radioOptions = settingsRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(5);
    expect(radioOptions.at(0).text()).to.equal(
      'Feb 01, 2024 (Last Upload Date)'
    );
    expect(radioOptions.at(1).text()).to.equal(
      'Dec 01, 2023 - Feb 01, 2024 : Active for >2 months'
    );
    expect(radioOptions.at(2).text()).to.equal(
      'Dec 01, 2022 - Dec 01, 2023 : Active for >12 months'
    );
    expect(radioOptions.at(3).text()).to.equal(
      'Jun 01, 2021 - Dec 01, 2022 : Active for >1 year'
    );
    expect(radioOptions.at(4).text()).to.equal(
      'Jan 01, 2018 - Jun 01, 2021 : Active for >3 years'
    );
  });

  it('formats duration labels correctly for latest upload and prior range', () => {
    clock.jump(new Date('2023-04-01T00:00:00Z').getTime());
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-02-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
              uploadId: 'upload-1',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-03-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id2',
              uploadId: 'upload-2',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const settingsRadioGroup = wrapper.find('RadioGroup#settings');
    const radioOptions = settingsRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(2);
    expect(radioOptions.at(0).text()).to.equal(
      'Mar 01, 2023 (Last Upload Date)'
    );
    expect(radioOptions.at(1).text()).to.equal(
      'Feb 01, 2023 - Mar 01, 2023 : Active for 28 days'
    );
  });

  it('ends the latest settings entry at the latest datum of its upload when that is later', () => {
    latestDatumTimes['upload-2'] = moment('2023-03-20T00:00:00Z').valueOf();

    clock.jump(new Date('2023-04-01T00:00:00Z').getTime());
    mountWrapper({
      data: {
        data: {
          combined: [
            {
              type: 'pumpSettings',
              normalTime: moment('2023-02-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id1',
              uploadId: 'upload-1',
            },
            {
              type: 'pumpSettings',
              normalTime: moment('2023-03-01T00:00:00Z').valueOf(),
              source: 'source1',
              id: 'id2',
              uploadId: 'upload-2',
            },
          ],
        },
        timePrefs: { timezoneName: 'UTC' },
      },
    });
    wrapper.update();
    const settingsRadioGroup = wrapper.find('RadioGroup#settings');
    const radioOptions = settingsRadioGroup.find('Radio');
    expect(radioOptions).to.have.lengthOf(2);
    expect(radioOptions.at(0).text()).to.equal(
      'Mar 01, 2023 - Mar 20, 2023 : Active for 19 days'
    );
    // Earlier entries end where the next entry starts, regardless of the upload's latest datum
    expect(radioOptions.at(1).text()).to.equal(
      'Feb 01, 2023 - Mar 01, 2023 : Active for 28 days'
    );
  });

  describe('latest settings end date', () => {
    const pumpSettings = (id, source, date, uploadId) => ({
      type: 'pumpSettings',
      normalTime: moment(`${date}T00:00:00Z`).valueOf(),
      source,
      id,
      uploadId,
    });

    const settingsData = (combined, query = { chartType: 'settings' }) => ({
      query,
      data: { combined },
      timePrefs: { timezoneName: 'UTC' },
    });

    const lookedUpUploadIds = () => _.uniq(_.map(
      _.reject(useGetLatestDatumTimeByUploadQuery.mock.calls, ([, opts]) => opts?.skip),
      ([args]) => args.uploadId
    ));

    const settingsButtonText = () => wrapper.find('button#settings-selection').text();

    const applyDevice = (source) => {
      wrapper.find('button#device-selection').simulate('click');
      fireEvent.click(document.body.querySelector(`input[name="device"][value="${source}"]`));
      wrapper.find('button#apply-device-selection').simulate('click');
    };

    const applySettings = (id) => {
      wrapper.find('button#settings-selection').simulate('click');
      fireEvent.click(document.body.querySelector(`input[name="settings"][value="${id}"]`));
      wrapper.find('button#apply-settings-selection').simulate('click');
    };

    beforeEach(() => {
      clock.jump(new Date('2024-12-01T00:00:00Z').getTime());
    });

    it('shows no options or missing-settings message, and skips the latest-datum lookup, while the data belongs to another chart', () => {
      mountWrapper({
        data: settingsData([pumpSettings('old', 'source1', '2024-10-10', 'upload-old')], { chartType: 'daily' }),
      });

      expect(wrapper.find('#device-settings-selection')).to.have.lengthOf(0);
      expect(wrapper.find('RadioGroup#settings').find('Radio')).to.have.lengthOf(0);
      expect(wrapper.container.textContent).to.not.include('To see Therapy Settings');
      expect(useGetLatestDatumTimeByUploadQuery.mock.calls.length).to.be.above(0);
      expect(lookedUpUploadIds()).to.eql([]);
    });

    it('selects the newest entry and looks up only its upload once the settings query lands', () => {
      latestDatumTimes['upload-old'] = moment('2024-10-18T00:00:00Z').valueOf();
      latestDatumTimes['upload-new'] = moment('2024-11-06T00:00:00Z').valueOf();
      const oldSettings = pumpSettings('old', 'source1', '2024-10-10', 'upload-old');
      const newSettings = pumpSettings('new', 'source1', '2024-11-04', 'upload-new');

      mountWrapper({ data: settingsData([oldSettings], { chartType: 'daily' }) });
      wrapper.rerender(settingsElement({ data: settingsData([oldSettings, newSettings]) }));

      expect(settingsButtonText()).to.include('Nov 04, 2024 - Nov 06, 2024 : Active for 2 days');
      expect(lookedUpUploadIds()).to.eql(['upload-new']);
    });

    it('updates the newest row\'s end date when the lookup result arrives', () => {
      const data = settingsData([pumpSettings('new', 'source1', '2024-11-04', 'upload-new')]);

      mountWrapper({ data });
      expect(settingsButtonText()).to.include('Nov 04, 2024 (Last Upload Date)');

      latestDatumTimes['upload-new'] = moment('2024-11-06T00:00:00Z').valueOf();
      wrapper.rerender(settingsElement({ data }));
      expect(settingsButtonText()).to.include('Nov 04, 2024 - Nov 06, 2024 : Active for 2 days');
    });

    it('looks up the selected device\'s newest upload and shows that upload\'s end date after switching device', () => {
      latestDatumTimes['upload-a'] = moment('2024-11-10T00:00:00Z').valueOf();
      latestDatumTimes['upload-b'] = moment('2024-10-20T00:00:00Z').valueOf();

      mountWrapper({
        data: settingsData([
          pumpSettings('b1', 'source2', '2024-10-01', 'upload-b'),
          pumpSettings('a1', 'source1', '2024-11-01', 'upload-a'),
        ]),
      });
      expect(settingsButtonText()).to.include('Nov 01, 2024 - Nov 10, 2024 : Active for 9 days');

      applyDevice('source2');
      expect(settingsButtonText()).to.include('Oct 01, 2024 - Oct 20, 2024 : Active for 19 days');
      expect(_.last(lookedUpUploadIds())).to.equal('upload-b');
    });

    it('shows (Last Upload Date) for the newly selected device while its lookup is pending, not the previous device\'s end date', () => {
      latestDatumTimes['upload-a'] = moment('2024-11-10T00:00:00Z').valueOf();

      mountWrapper({
        data: settingsData([
          pumpSettings('b1', 'source2', '2024-10-01', 'upload-b'),
          pumpSettings('a1', 'source1', '2024-11-01', 'upload-a'),
        ]),
      });

      applyDevice('source2');
      expect(settingsButtonText()).to.include('Oct 01, 2024 (Last Upload Date)');
    });

    it('looks up the newest entry\'s own upload for a device used before and after another device, giving a positive duration', () => {
      latestDatumTimes['upload-a2'] = moment('2024-11-06T00:00:00Z').valueOf();
      latestDatumTimes['upload-b'] = moment('2024-10-18T00:00:00Z').valueOf();

      mountWrapper({
        data: settingsData([
          pumpSettings('a1', 'source1', '2024-09-01', 'upload-a1'),
          pumpSettings('b1', 'source2', '2024-10-01', 'upload-b'),
          pumpSettings('a2', 'source1', '2024-11-04', 'upload-a2'),
        ]),
      });

      expect(settingsButtonText()).to.include('Nov 04, 2024 - Nov 06, 2024 : Active for 2 days');
      expect(lookedUpUploadIds()).to.eql(['upload-a2']);
    });

    it('compares the latest entry\'s start and end days in the patient\'s timezone', () => {
      latestDatumTimes['upload-new'] = moment('2024-09-13T17:37:00Z').valueOf();

      mountWrapper({
        data: {
          ...settingsData([{ ...pumpSettings('new', 'source1', '2024-09-13', 'upload-new'), normalTime: moment('2024-09-13T04:54:00Z').valueOf() }]),
          timePrefs: { timezoneName: 'US/Pacific' },
        },
      });

      expect(settingsButtonText()).to.include('Sep 12, 2024 - Sep 13, 2024 : Active for 1 day');
    });

    it('shows the newest entry of a newly applied device, selected in the history with Apply disabled', () => {
      mountWrapper({
        data: settingsData([
          pumpSettings('a1', 'source1', '2024-09-01', 'upload-a1'),
          pumpSettings('b1', 'source2', '2024-10-01', 'upload-b'),
          pumpSettings('a2', 'source1', '2024-11-04', 'upload-a2'),
        ]),
      });

      const checkedSettingsId = () => document.body.querySelector('input[name="settings"]:checked')?.value;
      const settingsApplyDisabled = () => document.body.querySelector('button#apply-settings-selection').disabled;

      applySettings('a1');
      expect(settingsButtonText()).to.include('Sep 01, 2024 - Nov 04, 2024');
      expect(checkedSettingsId()).to.equal('a1');

      applyDevice('source2');
      expect(settingsButtonText()).to.include('Oct 01, 2024 (Last Upload Date)');
      expect(checkedSettingsId()).to.equal('b1');
      expect(settingsApplyDisabled()).to.be.true;

      applyDevice('source1');
      expect(settingsButtonText()).to.include('Nov 04, 2024 (Last Upload Date)');
      expect(checkedSettingsId()).to.equal('a2');
      expect(settingsApplyDisabled()).to.be.true;
    });

    it('keeps the selected entry when the current device is applied again', () => {
      mountWrapper({
        data: settingsData([
          pumpSettings('a1', 'source1', '2024-09-01', 'upload-a1'),
          pumpSettings('b1', 'source2', '2024-10-01', 'upload-b'),
          pumpSettings('a2', 'source1', '2024-11-04', 'upload-a2'),
        ]),
      });

      applySettings('a1');
      expect(settingsButtonText()).to.include('Sep 01, 2024 - Nov 04, 2024');

      applyDevice('source1');
      expect(settingsButtonText()).to.include('Sep 01, 2024 - Nov 04, 2024');
    });
  });

  describe('data connections', () => {
    let dataConnections;
    let dataConnectionsAddButton;
    let dataConnectionsCard;
    let dataConnectionsDialog;
    let dataConnectionsWrapper;
    let wrapper;

    const mockApi = {
      clinics: {
        getPatientFromClinic: sinon.stub(),
      }
    };

    const userPatient = {
      userid: '40',
      profile: {
        fullName: 'Fooey McBar'
      },
    };

    const clinicPatient = {
      id: '40',
      fullName: 'Fooey McBar',
    };

    const defaultProps = {
      currentPatientInViewId: '40',
      trackMetric: sinon.stub(),
    };

    const defaultWorkingState = {
      inProgress: false,
      completed: null,
      notification: null,
    };

    const defaultState = {
      blip: {
        working: {
          updatingClinicPatient: defaultWorkingState,
          sendingPatientDataProviderConnectRequest: defaultWorkingState,
        },
      },
    };

    const providerWrapper = store => props => {
      const { children } = props;

      return (
        <Provider store={store}>
          <ToastProvider>
            {children}
          </ToastProvider>
        </Provider>
      );
    };

    beforeEach(() => {
      dataConnections = () => wrapper.find('.data-connection').hostNodes();
      dataConnectionsAddButton = () => wrapper.find('#add-data-connections').hostNodes();
      dataConnectionsCard = () => wrapper.find('#data-connections-card');
      dataConnectionsDialog = () => wrapper.find('Dialog#data-connections');
      dataConnectionsWrapper = () => wrapper.find('#data-connections').hostNodes();
      if (!api.clinics) {
        api.clinics = {};
      }

      api.clinics.getPatientFromClinic = mockApi.clinics.getPatientFromClinic;

      mockUseHistory.mockReturnValue({
        location: { query: {}, pathname: '/settings' },
        replace: sinon.stub(),
      });
    });

    context('clinician user', () => {
      context('no active connections', () => {
        it('should show the data connections card and open the data connections modal when clicked', () => {
          const props = {
            ...defaultProps,
            patient: clinicPatient,
            isUserPatient: false,
          };

          const state = {
            blip: {
              ...defaultState.blip,
              selectedClinicId: 'clinic123',
            }
          };

          const store = mockStore(state);

          wrapper = renderWithCompat(<Settings {...props} />, { wrappingComponent: providerWrapper(store) });

          expect(dataConnectionsDialog().length).to.equal(0);
          expect(dataConnectionsCard().length).to.equal(1);
          expect(dataConnectionsCard().text()).to.include('Connect a Device Account');
          const callCount = props.trackMetric.callCount;
          dataConnectionsCard().simulate('click');

          sinon.assert.callCount(props.trackMetric, callCount + 1);
          sinon.assert.calledWith(props.trackMetric, 'Clicked Settings Add Data Connections', sinon.match({ source: 'card' }));
          expect(dataConnectionsDialog().length).to.equal(1);
        });
      });

      context('active connections to some providers', () => {
        it('should show the data connections and open the data connections modal when Add button is clicked', () => {
          const props = {
            ...defaultProps,
            isUserPatient: false,
            clinicPatient: {
              userid: '40',
              dataSources: [
                { providerName: availableProviders[0], state: 'connected' }
              ],
            },
          };

          const state = {
            blip: {
              ...defaultState.blip,
              selectedClinicId: 'clinic123',
            }
          };

          const store = mockStore(state);

          wrapper = renderWithCompat(<Settings {...props} />, { wrappingComponent: providerWrapper(store) });

          expect(dataConnectionsDialog().length).to.equal(0);
          expect(dataConnectionsCard().length).to.equal(0);
          expect(dataConnectionsWrapper().length).to.equal(1);
          expect(dataConnectionsWrapper().find(`#data-connection-${availableProviders[0]}`).hostNodes().length).to.equal(1);
          const callCount = props.trackMetric.callCount;

          expect(dataConnectionsAddButton().length).to.equal(1);
          dataConnectionsAddButton().simulate('click');

          sinon.assert.callCount(props.trackMetric, callCount + 1);
          sinon.assert.calledWith(props.trackMetric, 'Clicked Settings Add Data Connections', sinon.match({ source: 'button' }));
          expect(dataConnectionsDialog().length).to.equal(1);
        });
      });

      context('disconnected connection to some providers', () => {
        it('should show the data connections and open the data connections modal when Add button is clicked', () => {
          const props = {
            ...defaultProps,
            isUserPatient: false,
            clinicPatient: {
              userid: '40',
              dataSources: [
                { providerName: availableProviders[0], state: 'connected' },
                { providerName: availableProviders[1], state: 'disconnected' }
              ],
            },
          };

          const state = {
            blip: {
              ...defaultState.blip,
              selectedClinicId: 'clinic123',
            }
          };

          const store = mockStore(state);

          wrapper = renderWithCompat(<Settings {...props} />, { wrappingComponent: providerWrapper(store) });

          expect(dataConnectionsDialog().length).to.equal(0);
          expect(dataConnectionsCard().length).to.equal(0);
          expect(dataConnectionsWrapper().length).to.equal(1);
          expect(dataConnectionsWrapper().find(`#data-connection-${availableProviders[0]}`).hostNodes().length).to.equal(1);
          expect(dataConnectionsWrapper().find(`#data-connection-${availableProviders[1]}`).hostNodes().length).to.equal(0); // disconnected providers should not be shown
        });
      });

      context('active connections to all providers', () => {
        it('should show the data connections and the "Add" button', () => {
          const props = {
            ...defaultProps,
            isUserPatient: false,
            clinicPatient: {
              ...clinicPatient,
              dataSources: _.map(availableProviders, providerName => ({ providerName, state: 'pending' })),
            },
          };

          const state = {
            blip: {
              ...defaultState.blip,
              selectedClinicId: 'clinic123',
            }
          };

          const store = mockStore(state);

          wrapper = renderWithCompat(<Settings {...props} />, { wrappingComponent: providerWrapper(store) });


          // No modal or card
          expect(dataConnectionsDialog().length).to.equal(0);
          expect(dataConnectionsCard().length).to.equal(0);
          expect(dataConnectionsAddButton().length).to.equal(1);
          expect(dataConnectionsWrapper().length).to.equal(1);

          // Data connections shown for each provider (oura excluded for clinicians - requiresLoggedInUser)
          expect(dataConnections().length).to.equal(4);
          expect(dataConnections().find('#data-connection-abbott').hostNodes().length).to.equal(1);
          expect(dataConnections().find('#data-connection-dexcom').hostNodes().length).to.equal(1);
          expect(dataConnections().find('#data-connection-twiist').hostNodes().length).to.equal(1);
          expect(dataConnections().find('#data-connection-tandem').hostNodes().length).to.equal(1);
        });
      });
    });

    context('patient user', () => {
      context('no active connections', () => {
        it('should show the data connections card and open the data connections modal when clicked', () => {
          const props = {
            ...defaultProps,
            patient: userPatient,
            isUserPatient: true,
          };

          const store = mockStore(defaultState);
          wrapper = renderWithCompat(<Settings {...props} />, { wrappingComponent: providerWrapper(store) });

          expect(dataConnectionsDialog().length).to.equal(0);
          expect(dataConnectionsCard().length).to.equal(1);
          expect(dataConnectionsCard().text()).to.include('Connect a Device Account');
          const callCount = props.trackMetric.callCount;
          dataConnectionsCard().simulate('click');

          sinon.assert.callCount(props.trackMetric, callCount + 1);
          sinon.assert.calledWith(props.trackMetric, 'Clicked Settings Add Data Connections', sinon.match({ source: 'card' }));
          expect(dataConnectionsDialog().length).to.equal(1);
        });
      });

      context('active connections to some providers', () => {
        it('should show the data connections and open the data connections modal when Add button is clicked', () => {
          const props = {
            ...defaultProps,
            isUserPatient: true,
            patient: userPatient,
          };

          const state = {
            blip: {
              ...defaultState.blip,
              dataSources: [
                { providerName: availableProviders[0], state: 'connected' }
              ],
            }
          };

          const store = mockStore(state);
          wrapper = renderWithCompat(<Settings {...props} />, { wrappingComponent: providerWrapper(store) });

          expect(dataConnectionsDialog().length).to.equal(0);
          expect(dataConnectionsCard().length).to.equal(0);
          expect(dataConnectionsWrapper().length).to.equal(1);
          expect(dataConnectionsWrapper().find(`#data-connection-${availableProviders[0]}`).hostNodes().length).to.equal(1);
          const callCount = props.trackMetric.callCount;

          expect(dataConnectionsAddButton().length).to.equal(1);
          dataConnectionsAddButton().simulate('click');

          sinon.assert.callCount(props.trackMetric, callCount + 1);
          sinon.assert.calledWith(props.trackMetric, 'Clicked Settings Add Data Connections', sinon.match({ source: 'button' }));
          expect(dataConnectionsDialog().length).to.equal(1);
        });
      });

      context('active connections to all providers', () => {
        it('should show the data connections and the "Add" button', () => {
          const props = {
            ...defaultProps,
            isUserPatient: true,
            patient: userPatient,
          };

          const state = {
            blip: {
              ...defaultState.blip,
              loggedInUserId: '40', // Match patient.userid so oura (requiresLoggedInUser) shows
              dataSources: _.map(availableProviders, providerName => ({ providerName, state: 'pending' })),
            }
          };

          const store = mockStore(state);
          wrapper = renderWithCompat(<Settings {...props} />, { wrappingComponent: providerWrapper(store) });

          // No modal or card
          expect(dataConnectionsDialog().length).to.equal(0);
          expect(dataConnectionsCard().length).to.equal(0);
          expect(dataConnectionsAddButton().length).to.equal(1);
          expect(dataConnectionsWrapper().length).to.equal(1);

          // Data connections shown for each provider
          expect(dataConnections().length).to.equal(activeProviders.length);

          _.each(activeProviders, providerName => {
            expect(dataConnections().find(`#data-connection-${providerName}`).hostNodes().length).to.equal(1);
          });
        });
      });
    });

    context('patient is not logged in user nor are they being viewed within a clinic context', () => {
      context('no active connections', () => {
        it('should not show the data connections card nor the data connections wrapper', () => {
          const props = {
            ...defaultProps,
            patient: userPatient,
            isUserPatient: false,
          };

          const state = {
            blip: {
              ...defaultState.blip,
              selectedClinicId: null,
            }
          };

          const store = mockStore(state);
          wrapper = renderWithCompat(<Settings {...props} />, { wrappingComponent: providerWrapper(store) });

          expect(dataConnectionsCard().length).to.equal(0);
          expect(dataConnectionsWrapper().length).to.equal(0);
        });
      });
    });
  });
});
