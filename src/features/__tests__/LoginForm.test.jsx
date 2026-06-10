import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../context/AuthContext';
import LoginForm from '../LoginForm';
import { loginUser } from '../../api/auth';

jest.mock('../../api/auth', () => ({
  loginUser: jest.fn(),
}));

function renderLoginForm() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <LoginForm />
      </AuthProvider>
    </MemoryRouter>,
  );
}

function createDeferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

describe('LoginForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
  });

  describe('happy path', () => {
    // Prevents the email field from losing its accessible textbox contract.
    test('email input renders', () => {
      renderLoginForm();

      expect(screen.getByRole('textbox', { name: 'Email' })).toBeInTheDocument();
    });

    // Prevents the password field from disappearing or losing its label association.
    test('password input renders', () => {
      renderLoginForm();

      expect(screen.getByLabelText('Password')).toBeInTheDocument();
    });

    // Prevents the primary submit action from being removed or renamed unintentionally.
    test('submit button renders', () => {
      renderLoginForm();

      expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    });

    // Prevents auth requests from being sent with the wrong payload shape or values.
    test('successful submission calls API with correct payload', async () => {
      const user = userEvent.setup();
      loginUser.mockResolvedValue({
        user: { id: 1, name: 'Ada' },
        token: 'token-123',
      });

      renderLoginForm();

      await user.type(screen.getByRole('textbox', { name: 'Email' }), 'ada@example.com');
      await user.type(screen.getByLabelText('Password'), 'super-secret');
      await user.click(screen.getByRole('button', { name: 'Sign In' }));

      await waitFor(() => {
        expect(loginUser).toHaveBeenCalledWith({
          email: 'ada@example.com',
          password: 'super-secret',
        });
      });
    });

    // Prevents the loading affordance from regressing during an in-flight login request.
    test('loading state appears during request', async () => {
      const user = userEvent.setup();
      const deferred = createDeferred();
      loginUser.mockReturnValue(deferred.promise);

      renderLoginForm();

      await user.type(screen.getByRole('textbox', { name: 'Email' }), 'ada@example.com');
      await user.type(screen.getByLabelText('Password'), 'super-secret');
      await user.click(screen.getByRole('button', { name: 'Sign In' }));

      expect(screen.getByRole('button', { name: 'Loading...' })).toBeDisabled();

      deferred.resolve({
        user: { id: 1, name: 'Ada' },
        token: 'token-123',
      });

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Sign In' })).toBeEnabled();
      });
    });
  });

  describe('failure cases', () => {
    // Prevents rejected logins from failing silently without user-facing feedback.
    test('rejected login shows error message', async () => {
      const user = userEvent.setup();
      loginUser.mockRejectedValue(new Error('Invalid credentials'));

      renderLoginForm();

      await user.type(screen.getByRole('textbox', { name: 'Email' }), 'ada@example.com');
      await user.type(screen.getByLabelText('Password'), 'wrong-password');
      await user.click(screen.getByRole('button', { name: 'Sign In' }));

      expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();
    });
  });

  describe('edge cases', () => {
    // Prevents empty credentials from triggering an auth request.
    test('empty form submission does not call API', async () => {
      const user = userEvent.setup();

      renderLoginForm();

      await user.click(screen.getByRole('button', { name: 'Sign In' }));

      await waitFor(() => {
        expect(loginUser).not.toHaveBeenCalled();
      });
    });
  });
});
