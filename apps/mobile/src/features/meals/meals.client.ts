import { queryOptions } from '@tanstack/react-query';
import { ApiEndpoints, parseOrThrow, safeGet, type Campus } from '@skkuverse/shared';
import { mealsDailySchema } from './meals.schema';
import type { MealsDaily } from './meals.types';

const SERVER_MAX_AGE_MS = 5 * 60 * 1000;

export async function fetchMealsDaily(campus: Campus, date: string): Promise<MealsDaily> {
  const result = await safeGet(ApiEndpoints.meals(campus, date), (envelope) => envelope.data);
  if (!result.ok) throw new Error('Meals request failed', { cause: result.failure });
  return parseOrThrow(mealsDailySchema, result.data, 'GET /meals');
}

export function mealsDailyQueryOptions(campus: Campus, date: string) {
  return queryOptions({
    queryKey: ['meals', 'daily', campus, date],
    queryFn: () => fetchMealsDaily(campus, date),
    staleTime: SERVER_MAX_AGE_MS,
  });
}
