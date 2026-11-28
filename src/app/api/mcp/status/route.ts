import { NextResponse } from 'next/server';
import { checkGraftcodeConnection } from '@/lib/mcp-client';

export const dynamic = 'force-dynamic';

export async function GET() {
  const status = await checkGraftcodeConnection();
  return NextResponse.json(status);
}
