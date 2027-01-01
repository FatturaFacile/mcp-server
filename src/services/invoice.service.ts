import { ExecutionContext } from '../types/context.js';
import { SdkClientFactory } from '../sdk/client-factory.js';

export interface InvoiceItemDto {
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  total: number;
}

export interface InvoiceDto {
  id: string;
  number: string;
  customerId: string;
  customerName?: string | undefined;
  issueDate: string;
  dueDate?: string | undefined;
  status: 'draft' | 'issued' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  items: InvoiceItemDto[];
  subtotal: number;
  vatAmount: number;
  total: number;
  currency: string;
  notes?: string | undefined;
}

export class InvoiceService {
  public static async search(query: string, context: ExecutionContext): Promise<InvoiceDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<InvoiceDto[]>({
      endpoint: '/api/v1/invoices/search',
      queryParams: { q: query },
    });
  }

  public static async getById(id: string, context: ExecutionContext): Promise<InvoiceDto | null> {
    const client = SdkClientFactory.getClient(context);
    return client.request<InvoiceDto>({
      endpoint: `/api/v1/invoices/${id}`,
    });
  }

  public static async create(
    data: Partial<InvoiceDto>,
    context: ExecutionContext,
  ): Promise<InvoiceDto> {
    const client = SdkClientFactory.getClient(context);
    return client.request<InvoiceDto>({
      method: 'POST',
      endpoint: '/api/v1/invoices',
      body: data,
    });
  }

  public static async send(
    id: string,
    recipientEmail: string | undefined,
    context: ExecutionContext,
  ): Promise<{ success: boolean; id: string; recipient?: string }> {
    const client = SdkClientFactory.getClient(context);
    await client.command({
      method: 'POST',
      endpoint: `/api/v1/invoices/${id}/send`,
      body: { recipientEmail },
    });
    return { success: true, id, recipient: recipientEmail };
  }

  public static async cancel(
    id: string,
    reason: string | undefined,
    context: ExecutionContext,
  ): Promise<{ success: boolean; id: string; status: string }> {
    const client = SdkClientFactory.getClient(context);
    await client.command({
      method: 'POST',
      endpoint: `/api/v1/invoices/${id}/cancel`,
      body: { reason },
    });
    return { success: true, id, status: 'cancelled' };
  }

  public static async list(
    status: string | undefined,
    limit = 20,
    context: ExecutionContext,
  ): Promise<InvoiceDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<InvoiceDto[]>({
      endpoint: '/api/v1/invoices',
      queryParams: { status, limit },
    });
  }
}
