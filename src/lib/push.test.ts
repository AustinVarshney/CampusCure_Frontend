import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock('@/api/auth', () => ({ api: apiMocks }));

import { disablePush, enablePush, getPushState } from './push';

describe('browser push lifecycle', () => {
  let permission: NotificationPermission;
  let workerInstalled: boolean;
  let currentSubscription: PushSubscription | null;
  let subscription: PushSubscription;
  let requestPermission: ReturnType<typeof vi.fn>;
  let getRegistration: ReturnType<typeof vi.fn>;
  let getSubscription: ReturnType<typeof vi.fn>;
  let subscribe: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    permission = 'default';
    workerInstalled = true;
    currentSubscription = null;
    requestPermission = vi.fn(async () => permission);
    subscription = {
      endpoint: 'https://push.example/subscription',
      toJSON: () => ({ endpoint: 'https://push.example/subscription' }),
      unsubscribe: vi.fn(async () => true),
    } as unknown as PushSubscription;
    getSubscription = vi.fn(async () => currentSubscription);
    subscribe = vi.fn(async () => {
      currentSubscription = subscription;
      return subscription;
    });

    const registration = {
      pushManager: { getSubscription, subscribe },
    } as unknown as ServiceWorkerRegistration;
    getRegistration = vi.fn(async () => (workerInstalled ? registration : null));

    class MockNotification {
      static get permission() {
        return permission;
      }

      static requestPermission = requestPermission;
    }

    vi.stubGlobal('Notification', MockNotification);
    vi.stubGlobal('window', {
      Notification: MockNotification,
      PushManager: class {},
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal('navigator', {
      userAgent: 'test browser',
      serviceWorker: {
        getRegistration,
        ready: Promise.resolve(registration),
      },
    });

    apiMocks.get.mockResolvedValue({
      data: { enabled: true, publicKey: 'AQID' },
    });
    apiMocks.post.mockResolvedValue({ data: {} });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('reports the permission and local subscription state', async () => {
    permission = 'denied';
    expect(await getPushState()).toBe('denied');

    permission = 'granted';
    expect(await getPushState()).toBe('off');

    currentSubscription = subscription;
    expect(await getPushState()).toBe('on');
  });

  it('reports a missing service worker as unsupported', async () => {
    workerInstalled = false;
    expect(await getPushState()).toBe('unsupported');
  });

  it('surfaces configuration request failures instead of treating them as unavailable', async () => {
    apiMocks.get.mockRejectedValueOnce(new Error('Network unavailable'));
    await expect(getPushState()).rejects.toThrow('Network unavailable');
  });

  it('requests permission and registers a subscription with the backend', async () => {
    permission = 'granted';
    requestPermission.mockResolvedValue('granted');

    expect(await enablePush()).toBe('on');
    expect(subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: new Uint8Array([1, 2, 3]),
    });
    expect(apiMocks.post).toHaveBeenCalledWith('/notifications/push/subscribe', {
      subscription: { endpoint: 'https://push.example/subscription' },
    });
  });

  it('does not request permission again after the user has blocked notifications', async () => {
    permission = 'denied';
    expect(await enablePush()).toBe('denied');
    expect(requestPermission).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
  });

  it('attempts local unsubscribe and reports a backend failure', async () => {
    currentSubscription = subscription;
    apiMocks.post.mockRejectedValueOnce(new Error('Server unavailable'));

    await expect(disablePush()).rejects.toThrow('Server unavailable');
    expect(subscription.unsubscribe).toHaveBeenCalledOnce();
  });

  it('only removes the local subscription after server-side account erasure', async () => {
    currentSubscription = subscription;

    await disablePush({ serverCleanup: false });

    expect(apiMocks.post).not.toHaveBeenCalled();
    expect(subscription.unsubscribe).toHaveBeenCalledOnce();
  });
});
