// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock('@/api/auth', () => ({ api: apiMocks }));

import { PrivacyControlsCard } from './PrivacyControlsCard';

afterEach(cleanup);

const nativeGetComputedStyle = window.getComputedStyle.bind(window);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element) =>
    nativeGetComputedStyle(element),
  );
  apiMocks.get.mockResolvedValue({
    data: {
      policyVersion: '2026-09-21',
      purposes: ['account-and-authentication', 'complaint-handling'],
      hasCurrentConsent: true,
      history: [],
    },
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });
  apiMocks.post.mockResolvedValue({ data: { message: 'Your account was erased.' } });
});

const renderCard = (onErased = vi.fn(async () => undefined)) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(PrivacyControlsCard, { onErased }),
    ),
  );
  return { onErased, queryClient };
};

describe('PrivacyControlsCard', () => {
  it('records consent withdrawal separately from account erasure', async () => {
    renderCard();

    fireEvent.click(await screen.findByRole('button', { name: 'Withdraw consent' }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith('/me/consent', { granted: false });
    });
    expect(apiMocks.post).not.toHaveBeenCalledWith(
      '/me/erase',
      expect.anything(),
    );
  });

  it('requires the exact erasure phrase before calling the erasure endpoint', async () => {
    const onErased = vi.fn(async () => undefined);
    renderCard(onErased);

    fireEvent.click(await screen.findByRole('button', { name: 'Request account erasure' }));
    const confirmButton = screen.getByRole('button', { name: 'Erase my data' });
    expect(confirmButton).toHaveProperty('disabled', true);
    expect(apiMocks.post).not.toHaveBeenCalledWith('/me/erase', expect.anything());

    fireEvent.change(
      screen.getByRole('textbox', { name: 'Type ERASE MY DATA to confirm' }),
      { target: { value: 'ERASE MY DATA' } },
    );
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith('/me/erase', {
        confirm: 'ERASE MY DATA',
      });
      expect(onErased).toHaveBeenCalledOnce();
    });
  });
});
