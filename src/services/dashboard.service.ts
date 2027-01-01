import { ExecutionContext } from '../types/context.js';
import { SdkClientFactory } from '../sdk/client-factory.js';

export interface DashboardSummaryDto {
  period: string;
  revenue: number;
  openInvoicesCount: number;
  openInvoicesTotal: number;
  overdueInvoicesCount: number;
  overdueInvoicesTotal: number;
  activeQuotesCount: number;
  activeCustomersCount: number;
  cashFlowEstimate: number;
}

export class DashboardService {
  public static async getSummary(context: ExecutionContext): Promise<DashboardSummaryDto> {
    const client = SdkClientFactory.getClient(context);
    return client.request<DashboardSummaryDto>({
      endpoint: '/api/v1/dashboard/summary',
    });
  }

  public static async getCashFlow(
    context: ExecutionContext,
  ): Promise<{ months: string[]; inflow: number[]; outflow: number[]; net: number[] }> {
    const client = SdkClientFactory.getClient(context);
    return client.request({
      endpoint: '/api/v1/dashboard/cashflow',
    });
  }
}
