import { describe, it, expect, afterEach, vi } from 'vitest';
import { ErpIntegrationError } from '../../src/errors/erp.js';
import { InvoiceService } from '../../src/services/invoice.service.js';
import { createContext } from '../helpers/context.js';
import { commandCalls, dataCalls } from '../helpers/service-calls.js';
import {
  jsonResponse,
  networkError,
  noContent,
  serverError,
  stubErp,
} from '../helpers/fake-erp.js';

const failures = [
  { failure: 'HTTP 500', respond: serverError },
  { failure: 'a network error', respond: networkError },
];

describe('Domain services against the ERP API', () => {
  const context = createContext();

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe.each(failures)('when the API fails with $failure', ({ respond }) => {
    it.each([...dataCalls, ...commandCalls])(
      '$name rejects after one request',
      async ({ method, path, invoke }) => {
        const erp = stubErp(respond);

        const outcome = invoke(context);

        await expect(outcome).rejects.toBeInstanceOf(ErpIntegrationError);
        await expect(outcome).rejects.toMatchObject({ statusCode: 500, endpoint: path, method });
        expect(erp.requests).toHaveLength(1);
      },
    );
  });

  it.each(dataCalls)(
    '$name returns what the API answers',
    async ({ name, method, path, invoke }) => {
      const erp = stubErp(() => jsonResponse({ answeredFor: name }));

      await expect(invoke(context)).resolves.toEqual({ answeredFor: name });
      expect(erp.requests).toMatchObject([{ method, path }]);
    },
  );

  it.each(dataCalls)('$name rejects an empty answer', async ({ invoke }) => {
    stubErp(noContent);

    await expect(invoke(context)).rejects.toMatchObject({
      name: 'ErpIntegrationError',
      statusCode: 204,
    });
  });

  it.each(commandCalls)(
    '$name succeeds on a 204',
    async ({ method, path, sent, result, invoke }) => {
      const erp = stubErp(noContent);

      await expect(invoke(context)).resolves.toEqual(result);
      expect(erp.requests).toMatchObject([{ method, path }]);
      expect(erp.requests[0]!.body).toEqual(sent);
    },
  );

  it('does not invent a recipient when sending an invoice without one', async () => {
    const erp = stubErp(noContent);

    const sent = await InvoiceService.send('i1', undefined, context);

    expect(sent.recipient).toBeUndefined();
    expect(erp.requests[0]!.body).toEqual({});
  });
});
