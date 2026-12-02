import { NextResponse } from 'next/server';
import {
  handleAdminDeleteGalleryPhoto,
  handleAdminUpdateGalleryPhoto,
} from '@/lib/admin-api';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    return handleAdminUpdateGalleryPhoto(id, body);
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleAdminDeleteGalleryPhoto(id);
}
