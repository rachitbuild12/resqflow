import { NextResponse } from 'next/server';
import { getIncidentSummary } from '@/lib/backend/resqflow-service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const result = await getIncidentSummary();
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
