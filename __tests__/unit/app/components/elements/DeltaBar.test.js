import React from 'react';
import { render, screen } from '@testing-library/react';

import DeltaBar from '@app/components/elements/DeltaBar';

describe('DeltaBar', () => {
  it('labels the bar with the size of the change', () => {
    const ui = (props) => <DeltaBar {...props} />;

    const { rerender } = render(ui({ delta: -15, max: 30 }));
    expect(screen.getByText('15')).toBeInTheDocument();

    rerender(ui({ delta: 4, max: 30 }));
    expect(screen.getByText('4')).toBeInTheDocument();
  });
});
