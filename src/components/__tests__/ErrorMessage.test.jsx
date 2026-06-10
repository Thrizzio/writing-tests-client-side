import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorMessage from '../ErrorMessage';

describe('ErrorMessage', () => {
  describe('happy path', () => {
    // Prevents the component from dropping the server or validation message passed into it.
    test('renders message prop', () => {
      render(<ErrorMessage message="Unable to save your changes." />);

      expect(screen.getByText('Unable to save your changes.')).toBeInTheDocument();
    });

    // Prevents the retry affordance from disappearing when a retry callback is available.
    test('renders retry button when onRetry exists', () => {
      render(<ErrorMessage message="Network issue" onRetry={() => {}} />);

      expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    });

    // Prevents retry actions from becoming disconnected from the rendered button.
    test('clicking retry button calls handler', async () => {
      const user = userEvent.setup();
      const onRetry = jest.fn();

      render(<ErrorMessage message="Network issue" onRetry={onRetry} />);

      await user.click(screen.getByRole('button', { name: 'Try again' }));

      expect(onRetry).toHaveBeenCalledTimes(1);
    });
  });

  describe('failure cases', () => {});

  describe('edge cases', () => {
    // Prevents an inert retry button from rendering when no retry behavior exists.
    test('retry button is not rendered when onRetry is missing', () => {
      render(<ErrorMessage message="Network issue" />);

      expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    });
  });
});
