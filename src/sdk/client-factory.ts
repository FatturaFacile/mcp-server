import { ExecutionContext } from '../types/context.js';
import { config } from '../config/environment.js';
import { ErpHttpMethod, ErpIntegrationError } from '../errors/erp.js';

export interface ErpRequestOptions {
  method?: ErpHttpMethod;
  endpoint: string;
  queryParams?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

interface ErpExchange {
  readonly status: number;
  readonly data: unknown;
}

function parseErrorBody(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

export class ErpSdkClient {
  constructor(private readonly context: ExecutionContext) {}

  public async request<T>(options: ErpRequestOptions): Promise<T> {
    const { status, data } = await this.exchange(options);
    if (data === undefined) {
      throw new ErpIntegrationError(
        `ERP API returned an empty body on ${options.endpoint}`,
        status,
        options.endpoint,
        undefined,
        options.method ?? 'GET',
      );
    }
    return data as T;
  }

  public async command(options: ErpRequestOptions): Promise<void> {
    await this.exchange(options);
  }

  private async exchange(options: ErpRequestOptions): Promise<ErpExchange> {
    const { method = 'GET', endpoint, queryParams, body } = options;

    const url = new URL(endpoint, config.FATTURA_FACILE_API_URL);
    if (queryParams) {
      for (const [k, v] of Object.entries(queryParams)) {
        if (v !== undefined) {
          url.searchParams.append(k, String(v));
        }
      }
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Tenant-ID': this.context.tenant.tenantId,
      'X-Company-ID': this.context.company.companyId,
      'X-Correlation-ID': this.context.correlationId,
      Authorization: `Bearer ${config.FATTURA_FACILE_API_KEY}`,
    };

    try {
      const response = await fetch(url.toString(), {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new ErpIntegrationError(
          `ERP API request failed with status ${response.status}`,
          response.status,
          endpoint,
          { responseBody: parseErrorBody(errorText) },
          method,
        );
      }

      const text = await response.text();
      return { status: response.status, data: text ? (JSON.parse(text) as unknown) : undefined };
    } catch (err: unknown) {
      if (err instanceof ErpIntegrationError) {
        throw err;
      }
      throw new ErpIntegrationError(
        `ERP Connection error on ${endpoint}: ${err instanceof Error ? err.message : String(err)}`,
        500,
        endpoint,
        undefined,
        method,
      );
    }
  }
}

export class SdkClientFactory {
  public static getClient(context: ExecutionContext): ErpSdkClient {
    return new ErpSdkClient(context);
  }
}
