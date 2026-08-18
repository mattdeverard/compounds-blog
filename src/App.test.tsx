import { render, screen } from '@testing-library/react';

import { App } from './App';

describe('App', () => {
  it('renders the Compounds blog placeholder', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /canonical compounds blog/i })).toBeInTheDocument();
  });
});
