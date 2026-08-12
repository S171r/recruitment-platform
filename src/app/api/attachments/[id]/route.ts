import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Attachment from '@/models/Attachment';
import { getUserFromRequest } from '@/lib/auth';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteContext) {
  const user = getUserFromRequest(req);
  if (!user) return new NextResponse('Unauthorized', { status: 401 });

  try {
    await connectDB();
    const { id } = await params;

    const attachment = await Attachment.findById(id);
    if (!attachment) {
      return new NextResponse('Attachment not found', { status: 404 });
    }

    if (!attachment.fileData) {
      return new NextResponse('Attachment has no binary data stored', { status: 404 });
    }

    // Convert base64 data to binary buffer
    const buffer = Buffer.from(attachment.fileData, 'base64');

    // Create and return Response with correct headers
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': attachment.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(attachment.originalName)}"`,
        'Content-Length': String(buffer.length),
      },
    });
  } catch (err) {
    return new NextResponse(err instanceof Error ? err.message : 'Internal Server Error', { status: 500 });
  }
}
