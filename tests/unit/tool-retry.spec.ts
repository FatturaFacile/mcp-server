import { describe, it, expect, afterEach, vi } from 'vitest';
import { z } from 'zod';
import { BaseTool } from '../../src/tools/base/tool.js';
import { ToolMetadata } from '../../src/types/mcp.js';
import { rateLimiter } from '../../src/security/rate-limiter.js';
import * as customers from '../../src/tools/customers.js';
import { RegisterPaymentTool } from '../../src/tools/payments.js';
import { SendInvoiceTool } from '../../src/tools/invoices.js';
import { createContext } from '../helpers/context.js';
import * as erpFake from '../helpers/fake-erp.js';

class ThrowingTool extends BaseTool<unknown, never> {
  public override readonly metadata: ToolMetadata = {
    name: 'throwing_tool',
    description: 'Always fails',
    category: 'Testing',
    requiredScopes: [],
  };

  public override readonly inputSchema = z.unknown();

  public attempts = 0;

  constructor(private readonly thrown: unknown) {
    super();
  }

  protected override async handle(): Promise<never> {
    this.attempts++;
    throw this.thrown;
  }
}

const customer = { name: 'Rossi', taxId: 'IT01234567890', email: 'info@rossi.it' };
const payment = { invoiceId: 'i1', amount: 10, paymentMethod: 'cash' };

const writes = [
  { tool: new customers.CreateCustomerTool(), input: customer },
  { tool: new customers.UpdateCustomerTool(), input: { id: 'c1' } },
  { tool: new customers.DeleteCustomerTool(), input: { id: 'c1' } },
  { tool: new RegisterPaymentTool(), input: payment },
  { tool: new SendInvoiceTool(), input: { invoiceId: 'i1' } },
];

const getCustomer = new customers.GetCustomerTool();

describe('Tool retry policy', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe.each([
    { failure: 'HTTP 500', respond: erpFake.serverError },
    { failure: 'a network error', respond: erpFake.networkError },
  ])('on $failure', ({ respond }) => {
    it.each(writes)('$tool.metadata.name calls the API once', async ({ tool, input }) => {
      const erp = erpFake.stubErp(respond);

      const result = await tool.execute(input, createContext());

      expect(result.error?.code).toBe('ERP_INTEGRATION_ERROR');
      expect(erp.requests).toHaveLength(1);
    });

    it('retries a read three times', async () => {
      const erp = erpFake.stubErp(respond);

      const result = await getCustomer.execute({ id: 'c1' }, createContext());

      expect(result.error?.code).toBe('ERP_INTEGRATION_ERROR');
      expect(erp.requests).toHaveLength(3);
    });
  });

  it.each([400, 404, 429])('does not retry a read answered with %i', async (status) => {
    const erp = erpFake.stubErp(() => erpFake.textResponse('<html></html>', status));

    const result = await getCustomer.execute({ id: 'c1' }, createContext());

    expect(result.error?.details).toEqual({
      statusCode: status,
      endpoint: '/api/v1/customers/c1',
    });
    expect(erp.requests).toHaveLength(1);
  });

  it('does not retry a read answered with a body that is not JSON', async () => {
    const erp = erpFake.stubErp(() => erpFake.textResponse('<html></html>'));

    const result = await getCustomer.execute({ id: 'c1' }, createContext());

    expect(result.error).toEqual({
      code: 'ERP_INTEGRATION_ERROR',
      message: 'ERP API returned a body that is not JSON',
      details: { statusCode: 200, endpoint: '/api/v1/customers/c1' },
    });
    expect(erp.requests).toHaveLength(1);
  });

  it('recovers when a retried read succeeds', async () => {
    let attempts = 0;
    erpFake.stubErp((request) =>
      ++attempts === 1 ? erpFake.serverError(request) : erpFake.workingErp(request),
    );

    const result = await getCustomer.execute({ id: 'c1' }, createContext());

    expect(result.data).toEqual({ id: 'c1' });
    expect(attempts).toBe(2);
  });

  it.each([new Error('unexpected'), 'unexpected'])(
    'keeps retrying other failures and reports them as internal: %s',
    async (thrown) => {
      const tool = new ThrowingTool(thrown);

      const result = await tool.execute({}, createContext());

      expect(result.error).toEqual({ code: 'INTERNAL_ERROR', message: 'unexpected' });
      expect(tool.attempts).toBe(3);
    },
  );

  it('reports an exhausted rate limit as a protocol error', async () => {
    const context = createContext();
    while (rateLimiter.checkLimit(context.tenant.tenantId, context.user.userId).allowed);

    const result = await new ThrowingTool(new Error('unused')).execute({}, context);

    expect(result.error?.code).toBe('MCP_ERROR_-32029');
  });
});
