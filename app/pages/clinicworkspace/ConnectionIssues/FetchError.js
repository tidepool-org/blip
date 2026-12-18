import React from 'react';
import { Flex } from 'theme-ui';

import FilterByCategory from './filters/FilterByCategory';
import * as ErrorMessages from '../../../redux/constants/errorMessages';

const FetchError = () => (
  <>
    <FilterByCategory />
    <Flex sx={{ justifyContent: 'center', alignItems: 'center' }}>
      {ErrorMessages.ERR_FETCHING_CONNECTION_ISSUES_PATIENTS}
    </Flex>
  </>
);

export default FetchError;
