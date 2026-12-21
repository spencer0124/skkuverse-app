import { z } from 'zod';
import {
  CAMPUSES,
  finiteNumber,
  openEnum,
  openUnionArray,
  opt,
  optionalText,
  parsedBy,
  text,
  tolerantArray,
} from '@skkuverse/shared';
import type { MealsCafeteria, MealsCode, MealsCorner, MealsDaily, MealsMenuItem, MealsName } from './meals.types';

const nameSchema = z
  .object({ ko: text, en: optionalText })
  .transform(({ ko, en }) => ({ ko, en: en ?? ko }) satisfies MealsName);

const itemSchema = z
  .object({
    name: text,
    priceKrw: opt(finiteNumber).catch(undefined),
    kind: openEnum(['single', 'set'] as const, 'single'),
    dishes: tolerantArray(text, 'meals.dishes').catch([]),
    quantity: optionalText,
    options: tolerantArray(z.object({ name: text, extraKrw: finiteNumber }), 'meals.options').catch([]),
    tags: tolerantArray(text, 'meals.tags').catch([]),
  })
  .transform((item) => item satisfies MealsMenuItem);

const cornerSchema = z
  .object({
    name: text,
    floor: optionalText,
    isFixedMenu: z.boolean().catch(false),
    items: tolerantArray(itemSchema, 'meals.items').catch([]),
    needsReview: z.boolean().catch(false),
    rawText: z.string().catch(''),
  })
  .transform((corner) => corner satisfies MealsCorner);

function mealSchema<const C extends MealsCode>(code: C) {
  return z.object({ code: z.literal(code), corners: tolerantArray(cornerSchema, 'meals.corners') });
}

const cafeteriaSchema = z
  .object({
    id: text,
    name: nameSchema,
    building: opt(z.object({ skkuId: finiteNumber, name: nameSchema })).catch(undefined),
    floor: opt(nameSchema).catch(undefined),
    meals: openUnionArray(
      'code',
      { B: mealSchema('B'), L: mealSchema('L'), D: mealSchema('D'), S: mealSchema('S'), R: mealSchema('R') },
      'meals.meals',
    ),
  })
  .transform((cafeteria) => cafeteria satisfies MealsCafeteria);

export const mealsDailySchema = z.object({
  date: text,
  campus: parsedBy((value) => CAMPUSES.find((campus) => campus === value) ?? null),
  cafeterias: tolerantArray(cafeteriaSchema, 'meals.cafeterias'),
}) satisfies z.ZodType<MealsDaily>;
