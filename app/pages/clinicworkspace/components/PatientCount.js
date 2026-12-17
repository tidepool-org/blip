import React from 'react';
import { useTranslation } from 'react-i18next';
import { Text } from 'theme-ui';
import { colors as vizColors } from '@tidepool/viz';

const PatientCount = ({ total = 0, offset = 0, limit }) => {
  const { t } = useTranslation();

  // Failsafe if paged past total
  if (offset >= total) return null;

  const start = offset + 1;
  const end = Math.min(offset + limit, total);

  // Only one page worth of results
  if (total <= limit) return (
    <Text sx={{ fontSize: 0, color: vizColors.gray30 }}>
      {t('Showing {{ count }} patients', { count: total })}
    </Text>
  );

  // Last page with single result
  if (offset === total - 1) return (
    <Text sx={{ fontSize: 0, color: vizColors.gray30 }}>
      {t('Showing patient {{total}} of {{total}}', { total })}
    </Text>
  );

  // Multiple pages worth of results
  return (
    <Text sx={{ fontSize: 0, color: vizColors.gray30 }}>
      {t('Showing patients {{start}} - {{end}} of {{total}}', { start, end, total })}
    </Text>
  );
};

export default PatientCount;
