import { handleAdminDeleteBlockedDate } from '@/lib/admin-api';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleAdminDeleteBlockedDate(id);
}
