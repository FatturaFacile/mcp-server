import { ExecutionContext } from '../types/context.js';
import { SdkClientFactory } from '../sdk/client-factory.js';

export interface CompanyDto {
  id: string;
  legalName: string;
  taxId: string;
  vatNumber: string;
  pec?: string | undefined;
  sdiCode?: string | undefined;
  address: string;
  city: string;
  country: string;
  currency: string;
  isMain: boolean;
}

export class CompanyService {
  public static async getProfile(context: ExecutionContext): Promise<CompanyDto> {
    const client = SdkClientFactory.getClient(context);
    return client.request<CompanyDto>({
      endpoint: `/api/v1/companies/${context.company.companyId}`,
    });
  }

  public static async list(context: ExecutionContext): Promise<CompanyDto[]> {
    const client = SdkClientFactory.getClient(context);
    return client.request<CompanyDto[]>({
      endpoint: '/api/v1/companies',
    });
  }
}
