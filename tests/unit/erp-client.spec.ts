import { describe, it, expect, afterEach, vi } from 'vitest';
import { SdkClientFactory } from '../../src/sdk/client-factory.js';
import { ErpIntegrationError } from '../../src/errors/erp.js';
import { createContext } from '../helpers/context.js';
import { jsonResponse, noContent, stubErp, textResponse } from '../helpers/fake-erp.js';

describe('ErpSdkClient responses', () => {
  const context = createContext();
  const client = SdkClientFactory.getClient(context);
  const endpoint = '/api/v1/customers';

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the parsed body and sends query, body and tenant headers', async () => {
    const erp = stubErp(() => jsonResponse({ id: 'c1' }));

    const result = await client.request({
      method: 'POST',
      endpoint,
      queryParams: { limit: 5, status: undefined },
      body: { name: 'Rossi' },
    });

    expect(result).toEqual({ id: 'c1' });
    expect(erp.requests[0]).toMatchObject({
      method: 'POST',
      path: endpoint,
      query: { limit: '5' },
      body: { name: 'Rossi' },
    });
    expect(erp.requests[0]!.headers['X-Tenant-ID']).toBe(context.tenant.tenantId);
  });

  it.each([
    ['a 204', noContent],
    ['an empty 200', () => textResponse('')],
  ])('rejects %s when data is required and accepts it for a command', async (_label, respond) => {
    stubErp(respond);

    await expect(client.request({ endpoint })).rejects.toMatchObject({
      name: 'ErpIntegrationError',
      statusCode: respond().status,
      endpoint,
      method: 'GET',
    });
    await expect(client.request({ method: 'PUT', endpoint })).rejects.toMatchObject({
      method: 'PUT',
    });
    await expect(client.command({ method: 'DELETE', endpoint })).resolves.toBeUndefined();
  });

  it('rejects a successful status carrying a body that is not JSON', async () => {
    stubErp(() => textResponse('<html>maintenance</html>'));

    await expect(client.request({ endpoint })).rejects.toBeInstanceOf(ErpIntegrationError);
    await expect(client.command({ method: 'POST', endpoint })).rejects.toMatchObject({
      method: 'POST',
    });
  });

  it.each([
    [404, '<html>Not found</html>', '<html>Not found</html>'],
    [500, '{"message":"boom"}', { message: 'boom' }],
  ])('keeps status %i and its body', async (status, text, responseBody) => {
    stubErp(() => textResponse(text, status));

    await expect(client.request({ method: 'POST', endpoint })).rejects.toMatchObject({
      statusCode: status,
      endpoint,
      method: 'POST',
      context: { responseBody },
    });
  });

  it('keeps the status when the error body cannot be read', async () => {
    stubErp(() => {
      const response = textResponse('lost', 503);
      vi.spyOn(response, 'text').mockRejectedValue(new Error('socket closed'));
      return response;
    });

    await expect(client.command({ method: 'DELETE', endpoint })).rejects.toMatchObject({
      statusCode: 503,
      method: 'DELETE',
    });
  });

  it.each([
    ['an error', new TypeError('fetch failed')],
    ['a plain value', 'fetch failed'],
  ])('wraps a network failure thrown as %s', async (_label, thrown) => {
    stubErp(() => {
      throw thrown;
    });

    await expect(client.request({ endpoint })).rejects.toMatchObject({
      message: `ERP Connection error on ${endpoint}: fetch failed`,
      statusCode: 500,
      method: 'GET',
    });
  });
});
