import { NextRequest, NextResponse } from 'next/server';
import { createIncident, getIncidents } from '@/lib/backend/resqflow-service';
import type { IncidentSeverity, IncidentStatus, IncidentType } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = (searchParams.get('status') as IncidentStatus) || undefined;
    const severity = (searchParams.get('severity') as IncidentSeverity) || undefined;
    const type = (searchParams.get('type') as IncidentType) || undefined;
    const searchQuery = searchParams.get('searchQuery') || undefined;
    const isSimulatedParam = searchParams.get('isSimulated');
    const isSimulated = isSimulatedParam !== null ? isSimulatedParam === 'true' : undefined;
    const limit = searchParams.get('limit') ? Number(searchParams.get('limit')) : undefined;
    const sortBy = (searchParams.get('sortBy') as any) || undefined;
    const sortOrder = (searchParams.get('sortOrder') as any) || undefined;

    const result = await getIncidents({
      status,
      severity,
      type,
      searchQuery,
      isSimulated,
      limit,
      sortBy,
      sortOrder,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await createIncident(body);
    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }
    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
