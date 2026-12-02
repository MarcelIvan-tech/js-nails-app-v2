import { NextResponse } from 'next/server';
import {
  handleAdminListGallery,
  handleAdminUploadGalleryPhoto,
} from '@/lib/admin-api';
import { requireAdminSession } from '@/lib/supabase/admin-guard';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handleAdminListGallery();
}

export async function POST(request: Request) {
  const guard = await requireAdminSession();
  if (!guard.ok) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }
  try {
    const formData = await request.formData();
    return handleAdminUploadGalleryPhoto(formData, {
      requireAdmin: async () => guard,
    });
  } catch {
    return NextResponse.json(
      { error: 'Solicitud multipart inválida.' },
      { status: 400 }
    );
  }
}
