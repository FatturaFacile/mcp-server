import { describe, it, expect, afterEach, vi } from 'vitest';
import * as workflows from '../../src/workflows/definitions.js';
import { createContext } from '../helpers/context.js';
import {
  FakeResponder,
  jsonResponse,
  networkError,
  serverError,
  stubErp,
  workingErp,
} from '../helpers/fake-erp.js';

const failingOn =
  (pathEnd: string, failure: FakeResponder): FakeResponder =>
  (request) =>
    request.path.endsWith(pathEnd) ? failure(request) : workingErp(request);

describe('Workflows when the ERP API fails', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    { failure: 'HTTP 500', respond: serverError },
    { failure: 'a network error', respond: networkError },
  ])('deletes the new customer when the quote fails with $failure', async ({ respond }) => {
    const erp = stubErp(failingOn('/quotes', respond));

    const result = await new workflows.CustomerOnboardingWorkflow().execute(
      { customer: { name: 'Nuova Azienda' } },
      createContext(),
    );

    expect(result.status).toBe('rolled_back');
    expect(result.compensatedSteps).toEqual(['register_customer']);
    expect(erp.requests.map((request) => request.method)).toEqual(['POST', 'POST', 'DELETE']);
  });

  it('rolls back the conversion when the invoice cannot be sent', async () => {
    stubErp(failingOn('/send', serverError));

    const result = await new workflows.QuoteConversionWorkflow().execute(
      { quoteId: 'q1' },
      createContext(),
    );

    expect(result.status).toBe('rolled_back');
    expect(result.error).toBe('ERP API request failed with status 500');
    expect(result.executedSteps).toEqual(['convert_quote']);
  });

  it('stops at the first reminder that cannot be sent', async () => {
    const overdue = [{ id: 'i1' }, { id: 'i2' }];
    const erp = stubErp((request) =>
      request.method === 'GET' ? jsonResponse(overdue) : serverError(request),
    );

    const result = await new workflows.OverdueInvoiceRecoveryWorkflow().execute(
      {},
      createContext(),
    );

    expect(result.status).toBe('rolled_back');
    expect(erp.requests.map((request) => request.method)).toEqual(['GET', 'POST']);
  });

  it('does not produce a report without real metrics', async () => {
    stubErp(failingOn('/cashflow', serverError));

    const result = await new workflows.MonthlyExecutiveReportWorkflow().execute(
      {},
      createContext(),
    );

    expect(result.status).toBe('rolled_back');
    expect(result.output).toBeUndefined();
  });
});
