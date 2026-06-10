import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrdersList from '../OrdersList';
import { fetchOrders } from '../../api/orders';

jest.mock('../../api/orders', () => ({
  fetchOrders: jest.fn(),
}));

function createDeferred() {
  let resolve;
  let reject;

  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

describe('OrdersList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('happy path', () => {
    // Prevents successfully fetched orders from failing to render their visible details.
    test('renders returned orders', async () => {
      fetchOrders.mockResolvedValue([
        { id: '1', name: 'Starter Kit', date: '2026-06-01', status: 'Delivered' },
        { id: '2', name: 'Office Chair', date: '2026-06-02', status: 'Processing' },
      ]);

      render(<OrdersList />);

      expect(await screen.findByText('Starter Kit')).toBeInTheDocument();
      expect(screen.getByText('Office Chair')).toBeInTheDocument();
      expect(screen.getByText('2026-06-01')).toBeInTheDocument();
      expect(screen.getByText('Delivered')).toBeInTheDocument();
      expect(screen.getByText('Processing')).toBeInTheDocument();
    });
  });

  describe('failure cases', () => {
    // Prevents API failures from leaving the user without a recoverable error state.
    test('renders error state when API rejects', async () => {
      fetchOrders.mockRejectedValue(new Error('Failed to fetch orders'));

      render(<OrdersList />);

      expect(
        await screen.findByText('Something went wrong loading your orders.'),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    });

    // Prevents the retry path from becoming detached from the refetch handler after a failure.
    test('clicking retry button calls the API again', async () => {
      const user = userEvent.setup();
      fetchOrders
        .mockRejectedValueOnce(new Error('Failed to fetch orders'))
        .mockResolvedValueOnce([
          { id: '1', name: 'Replacement Cable', date: '2026-06-03', status: 'In Transit' },
        ]);

      render(<OrdersList />);

      await user.click(await screen.findByRole('button', { name: 'Try again' }));

      await waitFor(() => {
        expect(fetchOrders).toHaveBeenCalledTimes(2);
      });

      expect(await screen.findByText('Replacement Cable')).toBeInTheDocument();
    });
  });

  describe('edge cases', () => {
    // Prevents an empty API response from rendering a blank screen instead of the empty state.
    test('renders empty state when API returns []', async () => {
      fetchOrders.mockResolvedValue([]);

      render(<OrdersList />);

      expect(await screen.findByText('No orders yet')).toBeInTheDocument();
      expect(screen.getByText('Your first order will appear here.')).toBeInTheDocument();
    });

    // Prevents loading requests from showing stale success or error content before resolution.
    test('verify loading state if component supports it', async () => {
      const deferred = createDeferred();
      fetchOrders.mockReturnValue(deferred.promise);

      render(<OrdersList />);

      await waitFor(() => {
        expect(fetchOrders).toHaveBeenCalledTimes(1);
      });

      expect(screen.queryByText('No orders yet')).not.toBeInTheDocument();
      expect(
        screen.queryByText('Something went wrong loading your orders.'),
      ).not.toBeInTheDocument();

      deferred.resolve([
        { id: '1', name: 'Desk Lamp', date: '2026-06-04', status: 'Delivered' },
      ]);

      expect(await screen.findByText('Desk Lamp')).toBeInTheDocument();
    });
  });
});
