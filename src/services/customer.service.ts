import { ExecutionContext } from '../types/context.js';
import { SdkClientFactory } from '../sdk/client-factory.js';

export interface CustomerDto {
  id: string;
  name: string;
  taxId: string;
  vatNumber?: string | undefined;
  email: string;
  phone?: string | undefined;
  address?: string | undefined;
  city?: string | undefined;
  zipCode?: string | undefined;
  country: string;
  createdAt: string;
}

export class CustomerService {
  public static async search(query: string, context: ExecutionContext): Promise<CustomerDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<CustomerDto[]>({
      endpoint: '/api/v1/customers/search',
      queryParams: { q: query },
    });
  }

  public static async getById(id: string, context: ExecutionContext): Promise<CustomerDto | null> {
    const client = SdkClientFactory.getClient(context);
    return client.request<CustomerDto>({
      endpoint: `/api/v1/customers/${id}`,
    });
  }

  public static async create(
    data: Partial<CustomerDto>,
    context: ExecutionContext,
  ): Promise<CustomerDto> {
    const client = SdkClientFactory.getClient(context);
    return client.request<CustomerDto>({
      method: 'POST',
      endpoint: '/api/v1/customers',
      body: data,
    });
  }

  public static async update(
    id: string,
    data: Partial<CustomerDto>,
    context: ExecutionContext,
  ): Promise<CustomerDto> {
    const client = SdkClientFactory.getClient(context);
    return client.request<CustomerDto>({
      method: 'PUT',
      endpoint: `/api/v1/customers/${id}`,
      body: data,
    });
  }

  public static async delete(
    id: string,
    context: ExecutionContext,
  ): Promise<{ success: boolean; id: string }> {
    const client = SdkClientFactory.getClient(context);
    await client.command({
      method: 'DELETE',
      endpoint: `/api/v1/customers/${id}`,
    });
    return { success: true, id };
  }

  public static async list(limit = 20, context: ExecutionContext): Promise<CustomerDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<CustomerDto[]>({
      endpoint: '/api/v1/customers',
      queryParams: { limit },
    });
  }
}
