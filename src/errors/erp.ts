import { BaseError } from './base.js';

export type ErpHttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export class ErpIntegrationError extends BaseError {
  public override readonly code = 'ERP_INTEGRATION_ERROR';
  public readonly statusCode?: number | undefined;
  public readonly endpoint?: string | undefined;
  public readonly method?: ErpHttpMethod | undefined;

  constructor(
    message: string,
    statusCode?: number,
    endpoint?: string,
    context?: Record<string, unknown>,
    method?: ErpHttpMethod,
  ) {
    super(message, { ...context, statusCode, endpoint, method });
    this.statusCode = statusCode;
    this.endpoint = endpoint;
    this.method = method;
  }
}
