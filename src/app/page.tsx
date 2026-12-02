import { CotizadorApp } from '@/components/CotizadorApp';
import {
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from '@/lib/admin-auth';
import { loadPublicStudioBootstrap } from '@/lib/studio-data';
import { getOptionalAdminSession } from '@/lib/supabase/admin-guard';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [bootstrap, adminSession] = await Promise.all([
    loadPublicStudioBootstrap(),
    getOptionalAdminSession(),
  ]);

  return (
    <CotizadorApp
      servicesCatalog={bootstrap.servicesCatalog}
      studioSettings={bootstrap.studioSettings}
      galleryPhotos={bootstrap.galleryPhotos}
      initialBusyIntervals={bootstrap.busyIntervals}
      initialBlockedRules={bootstrap.blockedRules}
      availabilityUnavailable={Boolean(bootstrap.availabilityUnavailable)}
      initialIsAdmin={adminSession.isAdmin}
      adminEmail={adminSession.email}
      persistAppointments={isSupabaseConfigured() && isSupabaseAdminConfigured()}
    />
  );
}
