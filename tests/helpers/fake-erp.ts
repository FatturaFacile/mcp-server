import { vi } from 'vitest';

export interface FakeRequest {
  readonly method: string;
  readonly path: string;
  readonly query: Record<string, string>;
  readonly headers: Record<string, string>;
  readonly body: Record<string, unknown> | undefined;
}

export type FakeResponder = (request: FakeRequest) => Response;

export const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export const textResponse = (body: string, status = 200): Response =>
  new Response(body, { status });

export const noContent = (): Response => new Response(null, { status: 204 });

export const serverError: FakeResponder = () => jsonResponse({ message: 'boom' }, 500);

export const networkError: FakeResponder = () => {
  throw new TypeError('fetch failed');
};

const companyProfile = { id: 'comp_main', legalName: 'Fattura Facile S.r.l.' };

const collectionPath =
  /\/(search|companies|customers|invoices|payments|products|projects|quotes|tasks)$/;

let sequence = 0;

function answerPost({ path, body }: FakeRequest): Response {
  if (/\/(send|cancel|refund)$/.test(path)) {
    return noContent();
  }

  const conversion = /\/quotes\/([^/]+)\/convert$/.exec(path);
  if (conversion) {
    const quoteId = conversion[1];
    return jsonResponse({ quoteId, invoiceId: `inv_from_${quoteId}`, invoiceNumber: 'FATT-1' });
  }

  sequence++;
  const defaults = path.endsWith('/payments') ? { status: 'completed' } : {};
  return jsonResponse({ id: `record_${sequence}`, ...defaults, ...body }, 201);
}

function answerGet({ path }: FakeRequest): Response {
  if (/\/companies\/[^/]+$/.test(path)) {
    return jsonResponse(companyProfile);
  }
  if (collectionPath.test(path)) {
    return jsonResponse([{ id: 'record_listed' }]);
  }
  return jsonResponse({ id: path.split('/').pop() });
}

export const workingErp: FakeResponder = (request) => {
  switch (request.method) {
    case 'DELETE':
      return noContent();
    case 'POST':
      return answerPost(request);
    case 'PUT':
      return jsonResponse({ id: request.path.split('/').pop(), ...request.body });
    default:
      return answerGet(request);
  }
};

export function stubErp(responder: FakeResponder = workingErp): { requests: FakeRequest[] } {
  const requests: FakeRequest[] = [];

  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const url = new URL(input);
    const request: FakeRequest = {
      method: init.method ?? 'GET',
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      headers: { ...(init.headers as Record<string, string>) },
      body: init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined,
    };
    requests.push(request);
    return responder(request);
  });

  return { requests };
}
