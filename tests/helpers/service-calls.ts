import { expect } from 'vitest';
import { ExecutionContext } from '../../src/types/context.js';
import { CompanyService } from '../../src/services/company.service.js';
import { CustomerService } from '../../src/services/customer.service.js';
import { DashboardService } from '../../src/services/dashboard.service.js';
import { InvoiceService } from '../../src/services/invoice.service.js';
import { PaymentService } from '../../src/services/payment.service.js';
import { ProductService } from '../../src/services/product.service.js';
import { ProjectService } from '../../src/services/project.service.js';
import { QuoteService } from '../../src/services/quote.service.js';

type Invoke = (context: ExecutionContext) => Promise<unknown>;

export interface ServiceCall {
  readonly name: string;
  readonly method: string;
  readonly path: string;
  readonly invoke: Invoke;
}

export interface CommandCall extends ServiceCall {
  readonly sent: Record<string, unknown> | undefined;
  readonly result: Record<string, unknown>;
}

const call = (name: string, method: string, path: string, invoke: Invoke): ServiceCall => ({
  name,
  method,
  path: `/api/v1/${path}`,
  invoke,
});

export const dataCalls: ServiceCall[] = [
  call('company profile', 'GET', 'companies/comp_main', (c) => CompanyService.getProfile(c)),
  call('company list', 'GET', 'companies', (c) => CompanyService.list(c)),
  call('customer search', 'GET', 'customers/search', (c) => CustomerService.search('a', c)),
  call('customer read', 'GET', 'customers/c1', (c) => CustomerService.getById('c1', c)),
  call('customer create', 'POST', 'customers', (c) => CustomerService.create({ name: 'A' }, c)),
  call('customer update', 'PUT', 'customers/c1', (c) => CustomerService.update('c1', {}, c)),
  call('customer list', 'GET', 'customers', (c) => CustomerService.list(5, c)),
  call('dashboard summary', 'GET', 'dashboard/summary', (c) => DashboardService.getSummary(c)),
  call('dashboard cashflow', 'GET', 'dashboard/cashflow', (c) => DashboardService.getCashFlow(c)),
  call('invoice search', 'GET', 'invoices/search', (c) => InvoiceService.search('a', c)),
  call('invoice read', 'GET', 'invoices/i1', (c) => InvoiceService.getById('i1', c)),
  call('invoice create', 'POST', 'invoices', (c) => InvoiceService.create({}, c)),
  call('invoice list', 'GET', 'invoices', (c) => InvoiceService.list('paid', 5, c)),
  call('payment register', 'POST', 'payments', (c) => PaymentService.register({}, c)),
  call('payment list', 'GET', 'payments', (c) => PaymentService.list(5, c)),
  call('product search', 'GET', 'products/search', (c) => ProductService.search('a', 'service', c)),
  call('product read', 'GET', 'products/p1', (c) => ProductService.getById('p1', c)),
  call('product create', 'POST', 'products', (c) => ProductService.create({}, c)),
  call('product list', 'GET', 'products/search', (c) => ProductService.list(undefined, 5, c)),
  call('project list', 'GET', 'projects', (c) => ProjectService.listProjects('active', c)),
  call('task list', 'GET', 'tasks', (c) => ProjectService.listTasks('p1', c)),
  call('quote search', 'GET', 'quotes/search', (c) => QuoteService.search('a', c)),
  call('quote read', 'GET', 'quotes/q1', (c) => QuoteService.getById('q1', c)),
  call('quote create', 'POST', 'quotes', (c) => QuoteService.create({}, c)),
  call('quote convert', 'POST', 'quotes/q1/convert', (c) => QuoteService.convertToInvoice('q1', c)),
  call('quote list', 'GET', 'quotes', (c) => QuoteService.list('draft', 5, c)),
];

export const commandCalls: CommandCall[] = [
  {
    ...call('customer delete', 'DELETE', 'customers/c1', (c) => CustomerService.delete('c1', c)),
    sent: undefined,
    result: { success: true, id: 'c1' },
  },
  {
    ...call('invoice send', 'POST', 'invoices/i1/send', (c) =>
      InvoiceService.send('i1', 'billing@rossi.it', c),
    ),
    sent: { recipientEmail: 'billing@rossi.it' },
    result: { success: true, id: 'i1', recipient: 'billing@rossi.it' },
  },
  {
    ...call('invoice cancel', 'POST', 'invoices/i1/cancel', (c) =>
      InvoiceService.cancel('i1', 'duplicate', c),
    ),
    sent: { reason: 'duplicate' },
    result: { success: true, id: 'i1', status: 'cancelled' },
  },
  {
    ...call('payment refund', 'POST', 'payments/y1/refund', (c) =>
      PaymentService.refund('y1', 'error', c),
    ),
    sent: { reason: 'error' },
    result: { paymentId: 'y1', status: 'refunded', refundedAt: expect.any(String) },
  },
];
