import { ExecutionContext } from '../types/context.js';
import { SdkClientFactory } from '../sdk/client-factory.js';

export interface ProductDto {
  id: string;
  code: string;
  name: string;
  description?: string | undefined;
  type: 'product' | 'service';
  price: number;
  vatRate: number;
  stock?: number | undefined;
  category: string;
}

export class ProductService {
  public static async search(
    query: string,
    type: 'product' | 'service' | undefined,
    context: ExecutionContext,
  ): Promise<ProductDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<ProductDto[]>({
      endpoint: '/api/v1/products/search',
      queryParams: { q: query, type },
    });
  }

  public static async getById(id: string, context: ExecutionContext): Promise<ProductDto | null> {
    const client = SdkClientFactory.getClient(context);
    return client.request<ProductDto>({
      endpoint: `/api/v1/products/${id}`,
    });
  }

  public static async create(
    data: Partial<ProductDto>,
    context: ExecutionContext,
  ): Promise<ProductDto> {
    const client = SdkClientFactory.getClient(context);
    return client.request<ProductDto>({
      method: 'POST',
      endpoint: '/api/v1/products',
      body: data,
    });
  }

  public static async list(
    type: 'product' | 'service' | undefined,
    _limit = 20,
    context: ExecutionContext,
  ): Promise<ProductDto[]> {
    return this.search('', type, context);
  }
}
