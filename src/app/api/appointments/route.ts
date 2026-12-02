import { NextResponse } from 'next/server';
import {
  handlePostAppointment,
  type PostAppointmentPayload,
} from '@/lib/studio-data';

export async function POST(request: Request) {
  let body: PostAppointmentPayload = {};
  try {
    body = (await request.json()) as PostAppointmentPayload;
  } catch {
    return NextResponse.json(
      { error: 'Formato JSON inválido.' },
      { status: 400 }
    );
  }
  return handlePostAppointment(body);
}
