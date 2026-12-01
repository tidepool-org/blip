import React from 'react';
import { useSelector } from 'react-redux';
import get from 'lodash/get';
import { Container as BaseContainer } from '@tidepool/design-system';

import ClinicianBannerImage from './ClinicianBanner.png';
import PersonalBannerImage from './PersonalBanner.png';
import personUtils from '../../../core/personutils';

export function Container(props) {
  const loggedInUserId = useSelector((state) => state.blip.loggedInUserId);
  const allUsersMap = useSelector((state) => state.blip.allUsersMap);
  const user = get(allUsersMap, loggedInUserId);

  const bannerImage = personUtils.isClinicianAccount(user)
    ? ClinicianBannerImage
    : PersonalBannerImage;

  return <BaseContainer bannerImage={bannerImage} {...props} />;
}

Container.propTypes = BaseContainer.propTypes;

export default Container;
