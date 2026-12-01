import React from 'react';
import { useTranslation } from 'react-i18next';

import ChangeMindImage from './Images/changeMindImage.svg';
import FuelingNextGenImage from './Images/fuelingNextGenImage.svg';
import { SlideShow, SlideShowItem } from '@tidepool/design-system';

function DataDonationSlideShow() {
  const { t } = useTranslation();

  return (
    <SlideShow
      mb={4}
      label={t('Data donation slideshow')}
      items={[
        {
          id: 'fuelingInnovation',
          title: t('Fueling the Next Generation of Diabetes Innovation'),
          content: t('The Tidepool Big Data Donation Project enables students, academics, and industry to innovate faster. By donating your data, you can help transform the landscape of diabetes management.'),
          image: FuelingNextGenImage,
          imageAlt: t('Illustration: fueling diabetes innovation'),
        },
        {
          id: 'changeMind',
          title: t('Can I change my mind later?'),
          content: t('You can stop sharing new data at any time. Go to your account settings and click "Stop Sharing Data." Please note that we cannot remove data that has already been shared.'),
          image: ChangeMindImage,
          imageAlt: t('Illustration: changing your mind about data sharing'),
        },
      ]}
      renderItem={({ item, index, isSnapPoint }) => (
        <SlideShowItem
          key={index}
          id={item.id}
          isSnapPoint={isSnapPoint}
          image={item.image}
          imageAlt={item.imageAlt}
          title={item.title}
          content={item.content}
        />
      )}
    />
  );
}

export default DataDonationSlideShow;
