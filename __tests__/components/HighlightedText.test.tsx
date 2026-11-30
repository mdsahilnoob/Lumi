import React from 'react';
import { render } from '@testing-library/react-native';
import { HighlightedText } from '@/app/components/HighlightedText';

describe('HighlightedText', () => {
  it('renders plain text when no term is supplied', async () => {
    const { getByText } = await render(<HighlightedText text="Plain note" term="" />);

    expect(getByText('Plain note')).toBeTruthy();
  });

  it('renders highlighted segments for matches', async () => {
    const { getByText, toJSON } = await render(
      <HighlightedText text="Plan the plan" term="plan" />
    );

    expect(getByText('Plan the plan')).toBeTruthy();
    expect(JSON.stringify(toJSON())).toContain('bg-primary/20');
  });
});
