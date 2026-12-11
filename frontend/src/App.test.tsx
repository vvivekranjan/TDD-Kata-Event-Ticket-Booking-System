import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { render } from '@testing-library/react';

describe('App', () => {
  it('renders login page when unauthenticated', () => {
    window.history.pushState({}, '', '/login');
    render(<App />);
    expect(screen.getByRole('heading', { name: /sign in to tickethub/i })).toBeInTheDocument();
  });
});
