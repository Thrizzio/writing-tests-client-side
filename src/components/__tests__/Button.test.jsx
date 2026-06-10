import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Button from '../Button';

describe('Button', () => {
  describe('happy path', () => {
    // Prevents regressions where the visible button label stops reflecting the provided prop.
    test('renders correct label text', () => {
      render(<Button label="Save changes" />);

      expect(
        screen.getByRole('button', { name: 'Save changes' }),
      ).toBeInTheDocument();
    });

    // Prevents duplicate submissions caused by the click handler firing more than once.
    test('calls onClick exactly once when clicked', async () => {
      const user = userEvent.setup();
      const onClick = jest.fn();

      render(<Button label="Submit" onClick={onClick} />);

      await user.click(screen.getByRole('button', { name: 'Submit' }));

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('failure cases', () => {});

  describe('edge cases', () => {
    // Prevents disabled actions from being interactive or dispatching accidental clicks.
    test('disabled button cannot be clicked and has disabled attribute', async () => {
      const user = userEvent.setup();
      const onClick = jest.fn();

      render(<Button label="Delete" onClick={onClick} disabled />);

      const button = screen.getByRole('button', { name: 'Delete' });

      expect(button).toBeDisabled();

      await user.click(button);

      expect(onClick).not.toHaveBeenCalled();
    });
  });
});
