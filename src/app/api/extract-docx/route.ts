import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const base64Data: string = body.base64Data || '';

    if (!base64Data) {
      return NextResponse.json({ error: 'No base64Data provided', text: '' }, { status: 400 });
    }

    const buffer = Buffer.from(base64Data, 'base64');

    // Dynamically import mammoth (avoids edge runtime issues)
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mammoth = require('mammoth');

    const result = await mammoth.extractRawText({ buffer });
    const text: string = result.value || '';

    return NextResponse.json({ text: text.trim(), charCount: text.length });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[extract-docx] Error:', message);
    return NextResponse.json({ error: message, text: '' }, { status: 500 });
  }
}
