import * as datetimeUtils from '../../../../app/core/datetime';

import { MS_IN_MIN, MS_IN_HOUR } from '../../../../app/core/constants';

/* global chai */
/* global sinon */
/* global describe */
/* global it */

const expect = chai.expect;

describe('datetime', function() {
  describe('convertMsPer24ToTimeString', () => {
    it('should convert an msPer24 timestamp to an hh:mm string', () => {
      expect(datetimeUtils.convertMsPer24ToTimeString(MS_IN_HOUR * 2 + MS_IN_MIN * 8)).to.equal('02:08');
      expect(datetimeUtils.convertMsPer24ToTimeString(MS_IN_HOUR * 17 + MS_IN_MIN * 59)).to.equal('17:59');
    });
  });

  describe('convertTimeStringToMsPer24', () => {
    it('should convert an hh:mm time string to an msPer24 timestamp', () => {
      expect(datetimeUtils.convertTimeStringToMsPer24('02:08')).to.equal(MS_IN_HOUR * 2 + MS_IN_MIN * 8);
      expect(datetimeUtils.convertTimeStringToMsPer24('17:59')).to.equal(MS_IN_HOUR * 17 + MS_IN_MIN * 59);
    });
  });

  describe('getLastN24HourPeriods', () => {
    it('should end at the start of the hour after the most recent datum and start N days earlier', () => {
      const mostRecentDatumDate = Date.parse('2025-10-20T15:23:00.000Z');
      const { startDate, endDate } = datetimeUtils.getLastN24HourPeriods(14, { timezoneAware: true, timezoneName: 'UTC' }, mostRecentDatumDate);

      expect(startDate.toISOString()).to.equal('2025-10-06T16:00:00.000Z');
      expect(endDate.toISOString()).to.equal('2025-10-20T16:00:00.000Z');
    });

    it('should cover the last N days through the end of today when there is no most recent datum', () => {
      const clock = sinon.useFakeTimers(Date.parse('2025-10-20T15:23:00.000Z'));
      const { startDate, endDate } = datetimeUtils.getLastN24HourPeriods(14, { timezoneAware: true, timezoneName: 'UTC' });

      expect(startDate.toISOString()).to.equal('2025-10-07T00:00:00.000Z');
      expect(endDate.toISOString()).to.equal('2025-10-21T00:00:00.000Z');

      clock.restore();
    });
  });
});
