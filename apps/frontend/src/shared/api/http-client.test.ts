import { ApiError, httpRequest } from './http-client';

describe('httpRequest', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends query params and custom headers and returns typed ApiResponse', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          success: true,
          message: 'OK',
          data: [{ id: 'p-1' }],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const response = await httpRequest<{ id: string }[]>('/products', {
      query: { page: 1, limit: 10, ignored: undefined },
      headers: { 'Idempotency-Key': 'key-123' },
    });

    expect(response.success).toBe(true);
    expect(response.data).toEqual([{ id: 'p-1' }]);
    expect(response.meta?.total).toBe(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/products\?page=1&limit=10$/);
    expect(init.headers).toEqual({
      Accept: 'application/json',
      'Idempotency-Key': 'key-123',
    });
  });

  it('throws ApiError with backend message when response is not ok or success is false', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: () =>
          Promise.resolve({
            success: false,
            message: 'Insufficient stock',
            data: null,
            meta: null,
          }),
      }),
    );

    await expect(
      httpRequest('/transactions', { method: 'POST', body: { quantity: 5 } }),
    ).rejects.toEqual(
      expect.objectContaining({
        name: 'ApiError',
        message: 'Insufficient stock',
        status: 409,
      }),
    );

    await expect(httpRequest('/transactions')).rejects.toBeInstanceOf(ApiError);
  });
});
