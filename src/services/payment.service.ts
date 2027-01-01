import { ExecutionContext } from '../types/context.js';
import { SdkClientFactory } from '../sdk/client-factory.js';

export interface PaymentDto {
  id: string;
  invoiceId: string;
  amount: number;
  paymentMethod: 'bank_transfer' | 'credit_card' | 'direct_debit' | 'cash';
  paidAt: string;
  reference?: string | undefined;
  status: 'completed' | 'pending' | 'failed' | 'refunded';
}

export class PaymentService {
  public static async register(
    data: Partial<PaymentDto>,
    context: ExecutionContext,
  ): Promise<PaymentDto> {
    const client = SdkClientFactory.getClient(context);
    return client.request<PaymentDto>({
      method: 'POST',
      endpoint: '/api/v1/payments',
      body: data,
    });
  }

  public static async refund(
    paymentId: string,
    reason: string | undefined,
    context: ExecutionContext,
  ): Promise<{ paymentId: string; status: string; refundedAt: string }> {
    const client = SdkClientFactory.getClient(context);
    await client.command({
      method: 'POST',
      endpoint: `/api/v1/payments/${paymentId}/refund`,
      body: { reason },
    });
    return {
      paymentId,
      status: 'refunded',
      refundedAt: new Date().toISOString(),
    };
  }

  public static async list(limit = 20, context: ExecutionContext): Promise<PaymentDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<PaymentDto[]>({
      endpoint: '/api/v1/payments',
      queryParams: { limit },
    });
  }
}
