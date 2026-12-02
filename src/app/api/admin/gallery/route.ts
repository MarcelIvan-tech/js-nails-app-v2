import { NextResponse } from 'next/server';
import {
  handleAdminListGallery,
  handleAdminUploadGalleryPhoto,
} from '@/lib/admin-api';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handleAdminListGallery();
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    return handleAdminUploadGalleryPhoto(formData);
  } catch {
    return NextResponse.json(
      { error: 'Solicitud multipart inválida.' },
      { status: 400 }
    );
  }
}
