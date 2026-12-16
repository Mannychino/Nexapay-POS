export interface FiberScript {
  code_hash: string;
  hash_type: string;
  args: string;
}

export interface FiberOutPoint {
  tx_hash: string;
  index: string;
}

export interface FiberUdtCellDep {
  out_point: FiberOutPoint;
  dep_type: string;
}

export interface FiberUdtDep {
  cell_dep?: FiberUdtCellDep;
  type_id?: FiberScript;
}

export interface FiberUdtConfig {
  name: string;
  script: FiberScript;
  auto_accept_amount: string | null;
  cell_deps: FiberUdtDep[];
}

export interface FiberNodeInfo {
  version: string;
  commit_hash: string;
  pubkey: string;
  features: string[];
  node_name: string | null;
  addresses: string[];
  chain_hash: string;
  open_channel_auto_accept_min_ckb_funding_amount: string;
  auto_accept_channel_ckb_funding_amount: string;
  default_funding_lock_script: FiberScript;
  tlc_expiry_delta: string;
  tlc_min_value: string;
  tlc_fee_proportional_millionths: string;
  channel_count: string;
  pending_channel_count: string;
  peers_count: string;
  udt_cfg_infos: FiberUdtConfig[];
}

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params: unknown;
}

export interface JsonRpcErrorResponse {
  code: number;
  message: string;
  data?: unknown;
}

export type FiberInvoiceCurrency = 'Fibb' | 'Fibt' | 'Fibd';

export type FiberInvoiceStatus =
  | 'Open'
  | 'Cancelled'
  | 'Expired'
  | 'Received'
  | 'Paid';

export interface FiberInvoiceData {
  timestamp: string;
  payment_hash: string;
  attrs: unknown[];
}

export interface FiberCkbInvoice {
  currency: FiberInvoiceCurrency;
  amount: string | null;
  signature: string | null;
  data: FiberInvoiceData;
}

export interface FiberInvoiceResult {
  invoice_address: string;
  invoice: FiberCkbInvoice;
}

export interface FiberGetInvoiceResult extends FiberInvoiceResult {
  status: FiberInvoiceStatus;
}

export interface FiberNewInvoiceParams {
  /** Hex-encoded shannons, e.g. 10 CKB = 0x3b9aca00. */
  amount: string;
  description?: string;
  currency: FiberInvoiceCurrency;
  expiry?: string;
  allow_mpp?: boolean;
  allow_trampoline_routing?: boolean;
}
