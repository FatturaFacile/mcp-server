import { ExecutionContext } from '../types/context.js';
import { SdkClientFactory } from '../sdk/client-factory.js';

export interface QuoteDto {
  id: string;
  number: string;
  customerId: string;
  customerName?: string | undefined;
  issueDate: string;
  expiryDate: string;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'converted';
  total: number;
  currency: string;
  notes?: string | undefined;
}

export class QuoteService {
  public static async search(query: string, context: ExecutionContext): Promise<QuoteDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<QuoteDto[]>({
      endpoint: '/api/v1/quotes/search',
      queryParams: { q: query },
    });
  }

  public static async getById(id: string, context: ExecutionContext): Promise<QuoteDto | null> {
    const client = SdkClientFactory.getClient(context);
    return client.request<QuoteDto>({
      endpoint: `/api/v1/quotes/${id}`,
    });
  }

  public static async create(
    data: Partial<QuoteDto>,
    context: ExecutionContext,
  ): Promise<QuoteDto> {
    const client = SdkClientFactory.getClient(context);
    return client.request<QuoteDto>({
      method: 'POST',
      endpoint: '/api/v1/quotes',
      body: data,
    });
  }

  public static async convertToInvoice(
    quoteId: string,
    context: ExecutionContext,
  ): Promise<{ quoteId: string; invoiceId: string; invoiceNumber: string }> {
    const client = SdkClientFactory.getClient(context);
    return client.request({
      method: 'POST',
      endpoint: `/api/v1/quotes/${quoteId}/convert`,
    });
  }

  public static async list(
    status: string | undefined,
    limit = 20,
    context: ExecutionContext,
  ): Promise<QuoteDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<QuoteDto[]>({
      endpoint: '/api/v1/quotes',
      queryParams: { status, limit },
    });
  }
}
