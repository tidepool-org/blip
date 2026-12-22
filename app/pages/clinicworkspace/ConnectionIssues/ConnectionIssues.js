import React, { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Trans, useTranslation } from 'react-i18next';
import { colors as vizColors } from '@tidepool/viz';
import Table from '../../../components/elements/Table';
import { Flex, Text } from 'theme-ui';

import AppliedFiltersList from './filters/AppliedFiltersList';
import FilterByCategory from './filters/FilterByCategory';
import FilterByTags from './filters/FilterByTags';
import FilterBySites from './filters/FilterBySites';
import PaginationController from './PaginationController';
import FetchError from './FetchError';
import EmptyContentNode from './EmptyNodeContent';

import EditPatientDialogController from './modals/EditPatientDialogController';
import DataConnectionsDialogController from './modals/DataConnectionsDialogController';

import { resetConnectionIssuesState } from './connectionIssuesSlice';
import useTableColumns from './useTableColumns';
import useConnectionIssuesPatients from './useConnectionIssuesPatients';

const tableContainerProps = {
  sx: {
    containerType: 'inline-size',
    transition: 'all 0.1s',
  },
};

const ConnectionIssues = ({ api }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const offset = useSelector(state => state.blip.connectionIssues.offset);

  const { data, currentData, isFetching, isError } = useConnectionIssuesPatients();

  const columns = useTableColumns();

  // Sync offset to data fetching resolution
  const resolvedOffset = data?.offset ?? offset;

  const emptyContentNode = useMemo(() => <EmptyContentNode />, []);

  // reset state on dismount
  useEffect(() => {
    return () => dispatch(resetConnectionIssuesState());
  }, []);

  if (isError) return <FetchError />;

  if (!data) return null;

  const patients = data?.data || [];

  const total = data?.meta?.count || 0;

  const isDataStale = isFetching && !currentData;
  const containerProps = { sx: { ...tableContainerProps.sx, opacity: isDataStale ? 0.25 : 1 } };

  return (
    <>
      <Flex mb={2}>
        <Trans>
          <Text sx={{ fontSize: 0, color: vizColors.blueGray50, fontStyle: 'italic' }}>
            Only patients with active device issues or delayed data from a <Text sx={{ fontWeight: 'bold' }}>cloud-connected device</Text> will be displayed.
          </Text>
        </Trans>
      </Flex>

      <Flex id="connection-issues-filters" mb={3} sx={{ gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <Text sx={{ fontSize: 0, color: 'grays.4' }}>{t('Filter By')}</Text>
        <FilterByTags />
        <FilterBySites />
      </Flex>

      <FilterByCategory />

      <AppliedFiltersList patientCount={total} />
      <Table
        id="connectionIssuesPatientsTable"
        variant="condensed"
        label="connectionIssuesPatientsTable"
        columns={columns}
        data={patients}
        containerProps={containerProps}
        emptyContentNode={emptyContentNode}
      />

      <PaginationController total={total} resolvedOffset={resolvedOffset} />

      <EditPatientDialogController api={api} patients={patients} />
      <DataConnectionsDialogController patients={patients}/>
    </>
  );
};

export default ConnectionIssues;
