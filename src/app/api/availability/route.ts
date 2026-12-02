import { handleGetAvailability } from '@/lib/studio-data';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  return handleGetAvailability(searchParams.get('month'));
}
