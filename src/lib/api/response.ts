import { NextResponse } from 'next/server';

export type ApiMeta = Record<string, unknown>;

export function apiOk<T>(data: T, init?: { status?: number; meta?: ApiMeta }) {
  return NextResponse.json(
    { data, error: null, meta: init?.meta ?? {} },
    { status: init?.status ?? 200 },
  );
}

export function apiError(message: string, status = 400, meta?: ApiMeta) {
  return NextResponse.json({ data: null, error: message, meta: meta ?? {} }, { status });
}
