import type {
  FiberGetInvoiceResult,
  FiberInvoiceCurrency,
  FiberInvoiceResult,
  FiberInvoiceStatus,
  FiberNewInvoiceParams,
  FiberNodeInfo,
  FiberScript,
  FiberUdtConfig,
  JsonRpcErrorResponse,
  JsonRpcRequest,
} from './fiber.types.js';

export class FiberRpcError extends Error {
  constructor(
    message: string,
    readonly code: number,
    readonly data: unknown,
  ) {
    super(message);
    this.name = 'FiberRpcError';
  }
}

export class FiberHttpError extends Error {
  constructor(readonly status: number) {
    super(`Fiber RPC returned HTTP ${status}`);
    this.name = 'FiberHttpError';
  }
}

export class FiberTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Fiber RPC timed out after ${timeoutMs}ms`);
    this.name = 'FiberTimeoutError';
  }
}

export class FiberTransportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FiberTransportError';
  }
}

export class FiberMalformedResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FiberMalformedResponseError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isHex(value: unknown): value is string {
  return isString(value) && /^0x[0-9a-fA-F]+$/.test(value);
}

function isPaymentHash(value: unknown): value is string {
  return isString(value) && /^0x[0-9a-fA-F]{64}$/.test(value);
}

function isScript(value: unknown): value is FiberScript {
  return (
    isRecord(value) &&
    isHex(value.code_hash) &&
    isString(value.hash_type) &&
    isString(value.args)
  );
}

function isUdtConfig(value: unknown): value is FiberUdtConfig {
  if (!isRecord(value)) return false;

  if (
    !isString(value.name) ||
    !isScript(value.script) ||
    !Array.isArray(value.cell_deps)
  ) {
    return false;
  }

  if (value.auto_accept_amount !== null && !isHex(value.auto_accept_amount)) {
    return false;
  }

  return value.cell_deps.every((dependency: unknown) => {
    if (!isRecord(dependency)) return false;

    if (dependency.type_id !== undefined && !isScript(dependency.type_id)) {
      return false;
    }

    if (dependency.cell_dep !== undefined) {
      const cellDep = dependency.cell_dep;

      if (
        !isRecord(cellDep) ||
        !isString(cellDep.dep_type) ||
        !isRecord(cellDep.out_point) ||
        !isHex(cellDep.out_point.tx_hash) ||
        !isHex(cellDep.out_point.index)
      ) {
        return false;
      }
    }

    return true;
  });
}

function isNodeInfo(value: unknown): value is FiberNodeInfo {
  if (!isRecord(value)) return false;

  const stringFields = [
    'version',
    'commit_hash',
    'pubkey',
    'chain_hash',
    'open_channel_auto_accept_min_ckb_funding_amount',
    'auto_accept_channel_ckb_funding_amount',
    'tlc_expiry_delta',
    'tlc_min_value',
    'tlc_fee_proportional_millionths',
    'channel_count',
    'pending_channel_count',
    'peers_count',
  ];

  if (!stringFields.every((field) => isString(value[field]))) {
    return false;
  }

  const hexFields = [
    'chain_hash',
    'open_channel_auto_accept_min_ckb_funding_amount',
    'auto_accept_channel_ckb_funding_amount',
    'tlc_expiry_delta',
    'tlc_min_value',
    'tlc_fee_proportional_millionths',
    'channel_count',
    'pending_channel_count',
    'peers_count',
  ];

  if (!hexFields.every((field) => isHex(value[field]))) {
    return false;
  }

  if (
    !Array.isArray(value.features) ||
    !value.features.every(isString) ||
    !Array.isArray(value.addresses) ||
    !value.addresses.every(isString) ||
    !(value.node_name === null || isString(value.node_name)) ||
    !isScript(value.default_funding_lock_script) ||
    !Array.isArray(value.udt_cfg_infos) ||
    !value.udt_cfg_infos.every(isUdtConfig)
  ) {
    return false;
  }

  return true;
}

const invoiceCurrencies: FiberInvoiceCurrency[] = ['Fibb', 'Fibt', 'Fibd'];

const invoiceStatuses: FiberInvoiceStatus[] = [
  'Open',
  'Cancelled',
  'Expired',
  'Received',
  'Paid',
];

function isInvoiceCurrency(value: unknown): value is FiberInvoiceCurrency {
  return (
    isString(value) &&
    invoiceCurrencies.includes(value as FiberInvoiceCurrency)
  );
}

function isInvoiceStatus(value: unknown): value is FiberInvoiceStatus {
  return (
    isString(value) && invoiceStatuses.includes(value as FiberInvoiceStatus)
  );
}

function isInvoiceResult(value: unknown): value is FiberInvoiceResult {
  if (!isRecord(value) || !isString(value.invoice_address)) {
    return false;
  }

  const invoice = value.invoice;

  if (!isRecord(invoice) || !isInvoiceCurrency(invoice.currency)) {
    return false;
  }

  if (
    !(invoice.amount === null || isHex(invoice.amount)) ||
    !(invoice.signature === null || isString(invoice.signature))
  ) {
    return false;
  }

  const data = invoice.data;

  return (
    isRecord(data) &&
    isHex(data.timestamp) &&
    isPaymentHash(data.payment_hash) &&
    Array.isArray(data.attrs)
  );
}

function isGetInvoiceResult(
  value: unknown,
): value is FiberGetInvoiceResult {
  return (
    isInvoiceResult(value) &&
    isRecord(value) &&
    isInvoiceStatus(value.status)
  );
}

function isRpcError(value: unknown): value is JsonRpcErrorResponse {
  return (
    isRecord(value) &&
    Number.isInteger(value.code) &&
    isString(value.message)
  );
}

export interface FiberRpcClientOptions {
  url: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
}

export class FiberRpcClient {
  private readonly fetchImpl: typeof fetch;
  private requestId = 0;

  constructor(private readonly options: FiberRpcClientOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async call(
    method: string,
    params: unknown,
  ): Promise<unknown> {
    const id = ++this.requestId;

    const request: JsonRpcRequest = {
      jsonrpc: '2.0',
      id,
      method,
      params,
    };

    const signal = AbortSignal.timeout(this.options.timeoutMs);

    let response: Response;

    try {
      response = await this.fetchImpl(this.options.url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify(request),
        signal,
      });
    } catch (error) {
      if (signal.aborted) {
        throw new FiberTimeoutError(this.options.timeoutMs);
      }

      throw new FiberTransportError(
        error instanceof Error ? error.message : 'Unknown transport error',
      );
    }

    if (!response.ok) {
      throw new FiberHttpError(response.status);
    }

    let payload: unknown;

    try {
      payload = await response.json();
    } catch {
      throw new FiberMalformedResponseError(
        'Fiber RPC returned invalid JSON',
      );
    }

    if (
      !isRecord(payload) ||
      payload.jsonrpc !== '2.0' ||
      payload.id !== id
    ) {
      throw new FiberMalformedResponseError(
        'Invalid JSON-RPC response envelope',
      );
    }

    const hasResult = Object.hasOwn(payload, 'result');
    const hasError = Object.hasOwn(payload, 'error');

    if (hasResult === hasError) {
      throw new FiberMalformedResponseError(
        'JSON-RPC response must contain either result or error',
      );
    }

    if (hasError) {
      if (!isRpcError(payload.error)) {
        throw new FiberMalformedResponseError(
          'Invalid JSON-RPC error object',
        );
      }

      throw new FiberRpcError(
        payload.error.message,
        payload.error.code,
        payload.error.data,
      );
    }

    return payload.result;
  }

  async getNodeInfo(): Promise<FiberNodeInfo> {
    const result = await this.call('node_info', []);

    if (!isNodeInfo(result)) {
      throw new FiberMalformedResponseError(
        'Fiber returned an invalid node_info result',
      );
    }

    return result;
  }

  async newInvoice(
    params: FiberNewInvoiceParams,
  ): Promise<FiberInvoiceResult> {
    const result = await this.call('new_invoice', [params]);

    if (!isInvoiceResult(result)) {
      throw new FiberMalformedResponseError(
        'Fiber returned an invalid new_invoice result',
      );
    }

    return result;
  }

  async getInvoice(paymentHash: string): Promise<FiberGetInvoiceResult> {
    const result = await this.call('get_invoice', [{ payment_hash: paymentHash }]);

    if (!isGetInvoiceResult(result)) {
      throw new FiberMalformedResponseError(
        'Fiber returned an invalid get_invoice result',
      );
    }

    return result;
  }

  async cancelInvoice(paymentHash: string): Promise<FiberGetInvoiceResult> {
    const result = await this.call('cancel_invoice', [{ payment_hash: paymentHash }]);

    if (!isGetInvoiceResult(result)) {
      throw new FiberMalformedResponseError(
        'Fiber returned an invalid cancel_invoice result',
      );
    }

    return result;
  }
}
