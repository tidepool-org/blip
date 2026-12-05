import React from 'react';
import { render, screen } from '@testing-library/react';

import DeltaBar from '@app/components/elements/DeltaBar';

describe('DeltaBar', () => {
  it('labels the bar with the change rounded to a whole number', () => {
    const ui = (props) => <DeltaBar {...props} />;

    const { rerender } = render(ui({ delta: -15.23, max: 30 }));
    expect(screen.getByText('15')).toBeInTheDocument();

    // A change above 0% and below 1% is still rounded, rather than shown as <1
    rerender(ui({ delta: 0.4, max: 30 }));
    expect(screen.queryByText('<1')).not.toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();

    rerender(ui({ delta: -0.6, max: 30 }));
    expect(screen.queryByText('<1')).not.toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });
});
