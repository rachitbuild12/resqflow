import { NextRequest, NextResponse } from 'next/server';
import { assignResponder } from '@/lib/backend/resqflow-service';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await assignResponder({
      incidentId: body.incidentId,
      responderId: body.responderId,
      notes: body.notes,
      actorName: body.actorName,
    });

    if (!result.success) {
      return NextResponse.json(result, { status: 400 });
    }
    return NextResponse.json(result, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
