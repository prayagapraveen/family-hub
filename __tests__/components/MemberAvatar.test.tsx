import React from 'react';
import { render } from '@testing-library/react-native';
import MemberAvatar from '../../src/components/MemberAvatar';

describe('MemberAvatar', () => {
  it('renders the first initial when no emoji is provided', () => {
    const { getByText } = render(<MemberAvatar name="Alice" color="#1976D2" />);
    expect(getByText('A')).toBeTruthy();
  });

  it('renders the emoji when provided, hiding the initial', () => {
    const { getByText, queryByText } = render(
      <MemberAvatar name="Alice" color="#1976D2" emoji="👩" />,
    );
    expect(getByText('👩')).toBeTruthy();
    expect(queryByText('A')).toBeNull();
  });

  it('uppercases the initial', () => {
    const { getByText } = render(<MemberAvatar name="bob" color="#000" />);
    expect(getByText('B')).toBeTruthy();
  });
});
