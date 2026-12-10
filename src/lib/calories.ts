/**
 * Contador de calorias — ESTIMATIVA do app, não faz parte da prescrição.
 * Valores aproximados com base na Tabela Brasileira de Composição de Alimentos (TACO)
 * e em porções caseiras médias. O plano da nutricionista não informa calorias.
 */
import type { Ingredient, MealSlot, Selection, Unit } from '../data/types';
import type { DayLog, DayPlan } from '../store/types';
import { SLOTS, resolveSelection } from './menu';

type PerUnit = Partial<Record<Unit, number>>;

/** kcal por unidade de medida, para cada chave de ingrediente do plano. */
const KCAL: Record<string, PerUnit> = {
  // Carboidratos cozidos (por colher de sopa cheia)
  'arroz-branco': { 'col. sopa': 32 },
  'arroz-integral': { 'col. sopa': 31 },
  'arroz-parboilizado': { 'col. sopa': 31 },
  'batata-baroa': { 'col. sopa': 24 },
  'batata-inglesa': { 'col. sopa': 16, g: 0.52 },
  'batata-doce': { 'col. sopa': 23, g: 0.77 },
  aipim: { 'col. sopa': 38 },
  inhame: { 'col. sopa': 29 },
  quinoa: { 'col. sopa': 24, g: 1.2 },
  'macarrao-integral': { 'col. sopa': 31 },
  milho: { 'col. sopa': 25 },
  'farinha-mandioca': { 'col. sopa': 58 },
  angu: { 'col. sopa': 21 },
  cuscuz: { 'col. sopa': 28, g: 3.6 },
  // Grãos cozidos
  feijao: { 'col. sopa': 15 },
  lentilha: { 'col. sopa': 19 },
  ervilha: { 'col. sopa': 18 },
  'grao-de-bico': { 'col. sopa': 33 },
  soja: { 'col. sopa': 30 },
  // Proteínas
  'file-frango': { g: 1.59 },
  'frango-desfiado': { g: 1.63, 'col. sopa': 41 },
  'peito-frango': { g: 1.19 },
  sobrecoxa: { g: 2.33 },
  contrafile: { g: 1.94 },
  patinho: { g: 2.19 },
  'carne-moida': { g: 1.9 },
  tilapia: { g: 1.28 },
  'mignon-suino': { g: 1.5 },
  salmao: { g: 2.29 },
  atum: { g: 1.2, 'col. sopa': 18 },
  ovos: { un: 72 },
  whey: { g: 4 },
  // Laticínios
  mucarela: { fatia: 50 },
  'mucarela-comum': { fatia: 66, g: 3.3 },
  'minas-light': { fatia: 36 },
  requeijao: { g: 1.8 },
  'requeijao-comum': { 'col. sopa': 45 },
  cottage: { 'col. sopa': 25 },
  ricota: { 'col. sopa': 45 },
  parmesao: { 'col. sopa': 45 },
  'iogurte-natural': { ml: 0.6 },
  'iogurte-semidesnatado': { ml: 0.45 },
  'leite-desnatado': { ml: 0.35 },
  'bebida-lactea': { un: 160 },
  // Pães e massas
  'pao-frances': { un: 150 },
  'pao-forma-integral': { fatia: 63 },
  'pao-sirio': { un: 135 },
  'pao-hamburguer': { un: 140 },
  rap10: { un: 113 },
  'goma-tapioca': { 'col. sopa': 24, g: 2.4 },
  'macarrao-cabelo-anjo': { g: 3.6 },
  'massa-pastel': { g: 3.1 },
  panko: { g: 3.6 },
  'flocao-milho': { g: 3.6 },
  'milho-pipoca': { xícara: 600 },
  'aveia-flocos': { g: 3.94, 'col. sopa': 39, 'col. chá': 12 },
  'farinha-aveia': { 'col. sopa': 30 },
  chia: { 'col. chá': 49 },
  // Frutas usadas como ingrediente
  'banana-da-terra': { un: 125 },
  'banana-nanica': { un: 83 },
  banana: { un: 85 },
  // Outros
  azeite: { 'col. chá': 40 },
  'legumes-picados': { 'col. sopa': 3 },
  'cha-camomila': { xícara: 2 },
  'cha-erva-doce': { xícara: 2 },
  baunilha: { 'col. chá': 3 },
  fermento: { 'col. chá': 2 },
  curcuma: { 'col. café': 3 },
  curry: { 'col. café': 3 },
  'lemon-pepper': { 'col. café': 3 },
  'paprica-defumada': { 'col. café': 3 },
};

/** kcal por porção da tabela de frutas do plano. */
const FRUIT_KCAL: Record<string, number> = {
  melancia: 60, morango: 30, framboesa: 8, acerola: 20, caju: 43, pitaya: 75, grapefruit: 80, melao: 58,
  amora: 17, 'camu-camu': 12, jabuticaba: 40, pitanga: 12, goiaba: 65, umbu: 22, caja: 28, kiwi: 45,
  tangerina: 38, laranja: 48, abacaxi: 48, 'ameixa-vermelha': 85, 'ameixa-preta': 25, araca: 15,
  atemoia: 145, caqui: 78, cupuacu: 50, figo: 21, graviola: 100, jambo: 14, jambolao: 12, lichia: 60,
  maca: 73, 'mamao-formosa': 68, 'manga-haden': 64, mangaba: 35, maracuja: 40, mirtilo: 26, nectarina: 60,
  pera: 85, pessego: 47, sapoti: 58, siriguela: 70, uva: 31, abacate: 96, avocado: 160, acai: 40,
  'ameixa-seca': 40, araticum: 80, bacuri: 60, buriti: 50, cacau: 60, coco: 40, 'uva-passa': 45,
  'fruta-do-conde': 96, 'fruta-pao': 80, inga: 20, jaca: 70, jenipapo: 55, pequi: 40, tamarindo: 72, tucuma: 50,
};

/** Itens "a gosto" que ainda assim têm calorias relevantes. */
const FREE_KCAL: Record<string, number> = {
  'leite-desnatado': 45, // leite do café com leite (~130 ml)
};

/** Estimativa de um ingrediente. `null` = não sabemos estimar. */
export function ingredientKcal(i: Ingredient): number | null {
  if (FRUIT_KCAL[i.key] !== undefined && i.category === 'frutas' && !KCAL[i.key]) return FRUIT_KCAL[i.key];
  if (i.free) return FREE_KCAL[i.key] ?? 0; // temperos, vegetais à vontade, café puro…
  if (i.qty === undefined || !i.unit) return null;
  const perUnit = KCAL[i.key]?.[i.unit];
  if (perUnit !== undefined) return perUnit * i.qty;
  if (i.grams && KCAL[i.key]?.g !== undefined) return KCAL[i.key].g! * i.grams;
  return null;
}

export interface MealKcal {
  kcal: number;
  /** Algum ingrediente ficou sem estimativa. */
  partial: boolean;
}

export function selectionKcal(sel: Selection | undefined): MealKcal | null {
  if (!sel) return null;
  const r = resolveSelection(sel);
  if (!r) return null;
  // Receita que rende várias porções sem rendimento informado: não dá para estimar a porção.
  if (r.option.batch && !r.option.batch.servings) return null;
  const servings = r.option.batch?.servings ?? 1;
  let kcal = 0;
  let partial = false;
  for (const ing of r.ingredients) {
    const k = ingredientKcal(ing);
    if (k === null) partial = true;
    else kcal += k;
  }
  return { kcal: Math.round(kcal / servings), partial };
}

export interface DayKcal {
  /** Total consumido (refeições concluídas + itens extras). */
  consumed: number;
  /** Estimativa por refeição concluída (null = sem estimativa, ex.: "comi outra coisa"). */
  bySlot: Partial<Record<MealSlot, number | null>>;
  extras: number;
  /** Estimativa do cardápio planejado do dia inteiro. */
  planned: number | null;
  partial: boolean;
}

export function dayKcal(log: DayLog | undefined, plan: DayPlan | undefined): DayKcal {
  const bySlot: DayKcal['bySlot'] = {};
  let consumed = 0;
  let partial = false;
  for (const s of SLOTS) {
    const m = log?.meals[s];
    if (m?.status !== 'concluida') continue;
    if (m.other) {
      bySlot[s] = null;
      continue;
    }
    const est = selectionKcal(m.selection ?? plan?.meals[s]);
    bySlot[s] = est?.kcal ?? null;
    if (est) consumed += est.kcal;
    if (!est || est.partial) partial = true;
  }
  const extras = (log?.extraFoods ?? []).reduce((a, f) => a + f.kcal, 0);
  let planned: number | null = null;
  if (plan) {
    planned = 0;
    for (const s of SLOTS) {
      const est = selectionKcal(plan.meals[s]);
      if (!est) {
        planned = null;
        break;
      }
      planned += est.kcal;
    }
  }
  return { consumed: consumed + extras, bySlot, extras, planned, partial };
}
