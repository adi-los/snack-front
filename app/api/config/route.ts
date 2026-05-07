import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const filePath = join(process.cwd(), 'public', 'context.json');
    const raw = readFileSync(filePath, 'utf-8');
    const config = JSON.parse(raw) as { name: string; gateway: string };

    return NextResponse.json(config);
  } catch (err) {
    console.error('Failed to read context.json', err);
    return NextResponse.json(
      { error: 'Configuration not available' },
      { status: 500 },
    );
  }
}
