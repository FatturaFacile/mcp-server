import { ExecutionContext } from '../types/context.js';
import { config } from '../config/environment.js';
import { ErpHttpMethod, ErpIntegrationError } from '../errors/erp.js';

export interface ErpRequestOptions {
  method?: ErpHttpMethod;
  endpoint: string;
  queryParams?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

function parseErrorBody(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function connectionError(
  err: unknown,
  endpoint: string,
  method: ErpHttpMethod,
): ErpIntegrationError {
  return new ErpIntegrationError(
    `ERP Connection error on ${endpoint}: ${err instanceof Error ? err.message : String(err)}`,
    500,
    endpoint,
    undefined,
    method,
  );
}

export class ErpSdkClient {
  constructor(private readonly context: ExecutionContext) {}

  public async request<T>(options: ErpRequestOptions): Promise<T> {
    const { method = 'GET', endpoint } = options;
    const response = await this.exchange(options);
    const text = await response.text().catch((err: unknown) => {
      throw connectionError(err, endpoint, method);
    });
    const bodyError = (message: string) =>
      new ErpIntegrationError(message, response.status, endpoint, undefined, method);

    if (!text) {
      throw bodyError(`ERP API returned an empty body on ${endpoint}`);
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw bodyError('ERP API returned a body that is not JSON');
    }
  }

  public async command(options: ErpRequestOptions): Promise<void> {
    const response = await this.exchange(options);
    await response.text().catch(() => '');
  }

  private async exchange(options: ErpRequestOptions): Promise<Response> {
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

      return response;
    } catch (err: unknown) {
      if (err instanceof ErpIntegrationError) {
        throw err;
      }
      throw connectionError(err, endpoint, method);
    }
  }
}

export class SdkClientFactory {
  public static getClient(context: ExecutionContext): ErpSdkClient {
    return new ErpSdkClient(context);
  }
}
