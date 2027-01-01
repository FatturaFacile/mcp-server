import { ToolResult } from '../../types/mcp.js';
import { ValidationError } from '../../errors/validation.js';
import { McpProtocolError } from '../../errors/mcp.js';
import { UnauthorizedError } from '../../errors/auth.js';
import { ErpIntegrationError } from '../../errors/erp.js';

export type ToolError = NonNullable<ToolResult['error']>;

export function toToolError(err: unknown): ToolError {
  if (err instanceof UnauthorizedError) {
    return {
      code: err.code,
      message: err.message,
      details: { requiredScope: err.requiredScope },
    };
  }

  if (err instanceof ValidationError) {
    return { code: err.code, message: err.message, details: err.validationErrors };
  }

  if (err instanceof McpProtocolError) {
    return { code: err.code, message: err.message, details: err.context };
  }

  if (err instanceof ErpIntegrationError) {
    return {
      code: err.code,
      message: err.message,
      details: { statusCode: err.statusCode, endpoint: err.endpoint },
    };
  }

  return { code: 'INTERNAL_ERROR', message: err instanceof Error ? err.message : String(err) };
}

export function isRetryableError(err: unknown): boolean {
  if (!(err instanceof ErpIntegrationError)) {
    return true;
  }
  if (err.method !== 'GET') {
    return false;
  }
  const { statusCode = 500 } = err;
  return statusCode < 400 || statusCode >= 500;
}
