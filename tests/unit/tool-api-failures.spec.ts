import { describe, it, expect, afterEach, vi } from 'vitest';
import { GetCompanyTool, ListCompaniesTool } from '../../src/tools/companies.js';
import { ListCustomersTool, DeleteCustomerTool } from '../../src/tools/customers.js';
import * as invoices from '../../src/tools/invoices.js';
import { ListPaymentsTool, RefundPaymentTool } from '../../src/tools/payments.js';
import { SearchProductTool, ListServicesTool } from '../../src/tools/products.js';
import { ListProjectsTool, ListTasksTool } from '../../src/tools/projects.js';
import { SearchQuoteTool, ConvertQuoteToInvoiceTool } from '../../src/tools/quotes.js';
import { createContext } from '../helpers/context.js';
import { jsonResponse, serverError, stubErp } from '../helpers/fake-erp.js';

const items = [{ description: 'Consulting', quantity: 1, unitPrice: 100 }];

const invoiceTools = [
  { tool: new invoices.SearchInvoiceTool(), input: { query: 'a' } },
  { tool: new invoices.GetInvoiceTool(), input: { id: 'i1' } },
  { tool: new invoices.CreateInvoiceTool(), input: { customerId: 'c1', items } },
  { tool: new invoices.SendInvoiceTool(), input: { invoiceId: 'i1' } },
  { tool: new invoices.CancelInvoiceTool(), input: { invoiceId: 'i1' } },
  { tool: new invoices.DuplicateInvoiceTool(), input: { invoiceId: 'i1' } },
  { tool: new invoices.ListInvoicesTool(), input: {} },
  { tool: new invoices.UpdateInvoiceTool(), input: { id: 'i1' } },
];

const otherTools = [
  { tool: new GetCompanyTool(), input: { id: 'comp_main' } },
  { tool: new ListCompaniesTool(), input: {} },
  { tool: new ListCustomersTool(), input: {} },
  { tool: new DeleteCustomerTool(), input: { id: 'c1' } },
  { tool: new ListPaymentsTool(), input: {} },
  { tool: new RefundPaymentTool(), input: { paymentId: 'y1' } },
  { tool: new SearchProductTool(), input: { query: 'a' } },
  { tool: new ListServicesTool(), input: {} },
  { tool: new ListProjectsTool(), input: {} },
  { tool: new ListTasksTool(), input: {} },
  { tool: new SearchQuoteTool(), input: { query: 'a' } },
  { tool: new ConvertQuoteToInvoiceTool(), input: { quoteId: 'q1' } },
];

describe('Tools when the ERP API fails', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([...invoiceTools, ...otherTools])(
    '$tool.metadata.name returns an ERP_INTEGRATION_ERROR',
    async ({ tool, input }) => {
      stubErp(serverError);

      const result = await tool.execute(input, createContext());

      expect(result.success).toBe(false);
      expect(result.data).toBeUndefined();
      expect(result.error).toEqual({
        code: 'ERP_INTEGRATION_ERROR',
        message: 'ERP API request failed with status 500',
        details: { statusCode: 500, endpoint: expect.stringContaining('/api/v1/') },
      });
    },
  );

  it.each(invoiceTools)('$tool.metadata.name succeeds when the API answers', async (entry) => {
    stubErp();

    const result = await entry.tool.execute(entry.input, createContext());

    expect(result.success).toBe(true);
  });

  it('reports the sent invoice without an invented recipient', async () => {
    stubErp();

    const result = await new invoices.SendInvoiceTool().execute(
      { invoiceId: 'i1' },
      createContext(),
    );

    expect(result.data).toEqual({ success: true, id: 'i1' });
  });

  it('fails the duplication of an invoice the API does not have', async () => {
    const erp = stubErp(() => jsonResponse(null));

    const result = await new invoices.DuplicateInvoiceTool().execute(
      { invoiceId: 'missing' },
      createContext(),
    );

    expect(result.error?.message).toBe('Invoice missing not found');
    expect(erp.requests.every((request) => request.method === 'GET')).toBe(true);
  });

  it('answers delete_invoice without calling the API', async () => {
    const erp = stubErp();

    const result = await new invoices.DeleteInvoiceTool().execute({ id: 'i1' }, createContext());

    expect(result.data).toEqual({ success: true, id: 'i1' });
    expect(erp.requests).toHaveLength(0);
  });
});
