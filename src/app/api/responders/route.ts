import { NextRequest, NextResponse } from 'next/server';
import { getAvailableResponders } from '@/lib/backend/resqflow-service';
import type { ResponderStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = (searchParams.get('status') as ResponderStatus) || undefined;
    const type = searchParams.get('type') || undefined;
    const nearLat = searchParams.get('nearLatitude') ? Number(searchParams.get('nearLatitude')) : undefined;
    const nearLon = searchParams.get('nearLongitude') ? Number(searchParams.get('nearLongitude')) : undefined;

    const result = await getAvailableResponders({
      status,
      type,
      nearLatitude: nearLat,
      nearLongitude: nearLon,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
