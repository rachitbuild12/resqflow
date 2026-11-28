import { NextRequest, NextResponse } from 'next/server';
import { getResourceAvailability, registerResource } from '@/lib/backend/resqflow-service';
import type { ResourceType } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = (searchParams.get('type') as ResourceType) || undefined;
    const minAvailable = searchParams.get('minAvailable') ? Number(searchParams.get('minAvailable')) : undefined;

    const result = await getResourceAvailability({ type, minAvailable });
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await registerResource(body);
    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }
    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
