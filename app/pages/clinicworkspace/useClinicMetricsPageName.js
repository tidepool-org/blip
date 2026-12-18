import React from 'react';
import { useLocation } from 'react-router-dom';

const useClinicMetricsPageName = () => {
  const { pathname } = useLocation();

  if (pathname.startsWith('/clinic-workspace/tide-dashboard')) {
    return 'TIDE Dashboard';
  }

  if (pathname.startsWith('/clinic-workspace/connection-issues')) {
    return 'Connection Issues Dashboard';
  }

  if (pathname.startsWith('/clinic-workspace')) {
    return 'Population Health';
  }

  if (/^\/patients\/[^/]+\/data(\/|$)/.test(pathname)) {
    return 'Patient Data';
  }

  return 'Unknown';
};

export default useClinicMetricsPageName;
