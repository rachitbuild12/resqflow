import { NextRequest, NextResponse } from 'next/server';
import { getIncidentById, prioritizeIncident, updateIncidentStatus } from '@/lib/backend/resqflow-service';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await getIncidentById(id);
    if (!result.success) {
      return NextResponse.json(result, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    if (body.newSeverity) {
      const result = await prioritizeIncident({
        incidentId: id,
        newSeverity: body.newSeverity,
        reason: body.reason,
        customPriorityScore: body.customPriorityScore,
        actorName: body.actorName,
      });
      return NextResponse.json(result);
    }

    if (body.newStatus) {
      const result = await updateIncidentStatus({
        incidentId: id,
        newStatus: body.newStatus,
        notes: body.notes,
        actorName: body.actorName,
      });
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { success: false, error: 'Provide either newSeverity or newStatus in the request body.' },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
