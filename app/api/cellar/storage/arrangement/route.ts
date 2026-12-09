import { NextRequest, NextResponse } from 'next/server';
import { requireCellar } from '@/lib/auth/session';
import { ApiError, apiError, checkOrigin } from '@/lib/api-error';
import { getStorage } from '@/lib/dal/storage';
import { listWines } from '@/lib/dal/wines';
import { withJournal } from '@/lib/dal/journal';
import { shelfArrangementInput } from '@/lib/shelf-order';

export const dynamic = 'force-dynamic';
const missingColumn = (error: { code?: string; message?: string } | null) => !!error && (error.code === '42703' || error.code === 'PGRST204' || /shelf_position/.test(error.message || ''));

// Saves the complete order of the one or two fridge levels a drag changed.
export async function PUT(request: NextRequest) {
  try {
    checkOrigin(request);
    const { supabase, cellar, user } = await requireCellar(request.nextUrl.searchParams.get('dataSource'));
    const levels = shelfArrangementInput(await request.json());
    const storage = await getStorage(supabase, cellar.id);
    const fridgeLevels = new Set(storage.locations.filter(location => location.fridge_id).map(location => location.label));
    if (levels.some(level => !fridgeLevels.has(level.label))) throw new ApiError(400, 'Choose a level in one of your wine fridges.');
    const ids = levels.flatMap(level => level.wineIds);
    if (ids.length) {
      const { data, error } = await supabase.from('wines').select('id, status').eq('cellar_id', cellar.id).in('id', ids);
      if (error) throw error;
      if (data.length !== ids.length || data.some(row => row.status !== 'in_cellar')) throw new ApiError(409, 'Some of these wines changed. Refresh and try again.');
    }
    for (const level of levels) {
      const results = await Promise.all(level.wineIds.map((id, position) => supabase.from('wines')
        .update({ location: level.label, shelf_position: position }).eq('cellar_id', cellar.id).eq('id', id)));
      const failed = results.find(result => result.error)?.error ?? null;
      if (missingColumn(failed)) throw new ApiError(409, 'Bottle order needs the latest database update (supabase/migrations/20261209000000_wine_shelf_order.sql).');
      if (failed) throw failed;
    }
    const wines = await withJournal(supabase, cellar.id, user.id, await listWines(supabase, cellar.id));
    return NextResponse.json({ wines }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return apiError(error); }
}
