import React from 'react';
import { useTranslation } from 'react-i18next';
import { Box } from 'theme-ui';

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

export default PatientCell;
