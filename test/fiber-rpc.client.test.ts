import { describe, expect, it, vi } from 'vitest';
import {
  FiberHttpError,
  FiberMalformedResponseError,
  FiberRpcClient,
  FiberRpcError,
  FiberTimeoutError,
  FiberTransportError,
} from '../src/modules/fiber/fiber-rpc.client.js';
import type { FiberNodeInfo } from '../src/modules/fiber/fiber.types.js';

const nodeInfoFixture: FiberNodeInfo = {
  version: '0.10.1',
  commit_hash: 'd9b6bbd 2026-11-14',
  pubkey: '021a46000e9e3811c49ede74919af979128111ce46b746235b909077b65abc6d64',
  features: [
    'GOSSIP_QUERIES_REQUIRED',
    'BASIC_MPP_REQUIRED',
    'TRAMPOLINE_ROUTING_REQUIRED',
    'CHANNEL_V2_OPTIONAL',
  ],
  node_name: null,
  addresses: [],
  chain_hash:
    '0x10639e0895502b5688a6be8cf69460d76541bfa4821629d86d62ba0aae3f9606',
  open_channel_auto_accept_min_ckb_funding_amount: '0x2540be400',
  auto_accept_channel_ckb_funding_amount: '0x2540be400',
  default_funding_lock_script: {
    code_hash:
      '0x9bd7e06f3ecf4be0f2fcd2188b23f1b9fcc88e5d4b65a8637b17723bbda3cce8',
    hash_type: 'type',
    args: '0xd35429c1472171cd33978d0ed52f225bf84b47a1',
  },
  tlc_expiry_delta: '0xdbba00',
  tlc_min_value: '0x0',
  tlc_fee_proportional_millionths: '0x3e8',
  channel_count: '0x1',
  pending_channel_count: '0x0',
  peers_count: '0x1',
  udt_cfg_infos: [
    {
      name: 'RUSD',
      script: {
        code_hash:
          '0x1142755a044bf2ee358cba9f2da187ce928c91cd4dc8692ded0337efa677d21a',
        hash_type: 'type',
        args: '0x878fcc6f1f08d48e87bb1c3b3d5083f23f8a39c5d5c764f253b55b998526439b',
      },
      auto_accept_amount: '0x3b9aca00',
      cell_deps: [
        {
          type_id: {
            code_hash:
              '0x00000000000000000000000000000000000000000000000000545950455f4944',
            hash_type: 'type',
            args: '0x97d30b723c0b2c66e9cb8d4d0df4ab5d7222cbb00d4a9a2055ce2e5d7f0d8b0f',
          },
        },
      ],
    },
  ],
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function createClient(fetchImpl: typeof fetch, timeoutMs = 1000) {
  return new FiberRpcClient({
    url: 'http://127.0.0.1:8227',
    timeoutMs,
    fetchImpl,
  });
}

describe('FiberRpcClient', () => {
  it('sends node_info and returns validated node information', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        jsonrpc: '2.0',
        id: 1,
        result: nodeInfoFixture,
      }),
    );

    const client = createClient(fetchMock);
    const result = await client.getNodeInfo();

    expect(result).toEqual(nodeInfoFixture);

    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:8227',
      expect.objectContaining({
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'node_info',
          params: [],
        }),
      }),
    );
  });

  it('throws FiberRpcError when Fiber returns a JSON-RPC error', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        jsonrpc: '2.0',
        id: 1,
        error: {
          code: -32601,
          message: 'Method not found',
        },
      }),
    );

    await expect(createClient(fetchMock).getNodeInfo()).rejects.toBeInstanceOf(
      FiberRpcError,
    );
  });

  it('throws FiberHttpError for unsuccessful HTTP responses', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('Unavailable', { status: 503 }),
    );

    await expect(createClient(fetchMock).getNodeInfo()).rejects.toBeInstanceOf(
      FiberHttpError,
    );
  });

  it('throws FiberMalformedResponseError for invalid JSON', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response('{invalid-json'),
    );

    await expect(createClient(fetchMock).getNodeInfo()).rejects.toBeInstanceOf(
      FiberMalformedResponseError,
    );
  });

  it('rejects a mismatched JSON-RPC request ID', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        jsonrpc: '2.0',
        id: 99,
        result: nodeInfoFixture,
      }),
    );

    await expect(createClient(fetchMock).getNodeInfo()).rejects.toBeInstanceOf(
      FiberMalformedResponseError,
    );
  });

  it('rejects a result that does not match the Fiber node_info schema', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        jsonrpc: '2.0',
        id: 1,
        result: {
          version: '0.10.1',
        },
      }),
    );

    await expect(createClient(fetchMock).getNodeInfo()).rejects.toBeInstanceOf(
      FiberMalformedResponseError,
    );
  });

  it('throws FiberTransportError when the connection fails', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error('Connection refused'));

    await expect(createClient(fetchMock).getNodeInfo()).rejects.toBeInstanceOf(
      FiberTransportError,
    );
  });

  it('throws FiberTimeoutError when the request times out', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener(
            'abort',
            () => reject(new DOMException('Aborted', 'AbortError')),
            { once: true },
          );
        }),
    );

    await expect(
      createClient(fetchMock, 5).getNodeInfo(),
    ).rejects.toBeInstanceOf(FiberTimeoutError);
  });
});