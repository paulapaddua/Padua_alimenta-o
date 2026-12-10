/**
 * Simulador de calorias — cálculos de referência (não substituem a nutricionista).
 * TMB pela equação de Mifflin-St Jeor; gasto total = TMB × fator de atividade.
 */

export type Sex = 'feminino' | 'masculino';
export type Activity = 'sedentario' | 'leve' | 'moderado' | 'intenso' | 'muito-intenso';
export type Goal = 'emagrecer-leve' | 'emagrecer' | 'manter' | 'hipertrofia-leve' | 'hipertrofia';

export interface EnergyInput {
  sex: Sex;
  age: number;
  weight: number; // kg
  height: number; // cm
  activity: Activity;
  goal: Goal;
}

export const ACTIVITY: Record<Activity, { label: string; detail: string; factor: number }> = {
  sedentario: { label: 'Sedentária', detail: 'Pouco ou nenhum exercício', factor: 1.2 },
  leve: { label: 'Leve', detail: 'Exercício 1 a 3 vezes por semana', factor: 1.375 },
  moderado: { label: 'Moderada', detail: 'Exercício 3 a 5 vezes por semana', factor: 1.55 },
  intenso: { label: 'Intensa', detail: 'Exercício 6 a 7 vezes por semana', factor: 1.725 },
  'muito-intenso': { label: 'Muito intensa', detail: 'Treino pesado diário ou trabalho físico', factor: 1.9 },
};

export const GOALS: Record<Goal, { label: string; detail: string; adjust: number; proteinPerKg: number; weeklyKg: string }> = {
  'emagrecer-leve': { label: 'Emagrecer devagar', detail: 'Déficit de ~10%', adjust: -0.1, proteinPerKg: 1.8, weeklyKg: '−0,25 kg' },
  emagrecer: { label: 'Emagrecer', detail: 'Déficit de ~20%', adjust: -0.2, proteinPerKg: 2.0, weeklyKg: '−0,5 kg' },
  manter: { label: 'Manter o peso', detail: 'Sem déficit nem superávit', adjust: 0, proteinPerKg: 1.4, weeklyKg: '0 kg' },
  'hipertrofia-leve': { label: 'Hipertrofia (ganho limpo)', detail: 'Superávit de ~10%', adjust: 0.1, proteinPerKg: 1.8, weeklyKg: '+0,25 kg' },
  hipertrofia: { label: 'Hipertrofia', detail: 'Superávit de ~15%', adjust: 0.15, proteinPerKg: 2.0, weeklyKg: '+0,35 kg' },
};

/** Taxa metabólica basal (kcal/dia) — Mifflin-St Jeor. */
export function bmr({ sex, age, weight, height }: Pick<EnergyInput, 'sex' | 'age' | 'weight' | 'height'>): number {
  return 10 * weight + 6.25 * height - 5 * age + (sex === 'masculino' ? 5 : -161);
}

export interface EnergyResult {
  bmr: number;
  tdee: number;
  target: number;
  /** A meta foi elevada até o mínimo seguro. */
  floored: boolean;
  bmi: number;
  macros: { protein: number; fat: number; carbs: number }; // gramas
  macrosKcal: { protein: number; fat: number; carbs: number };
}

export const MIN_KCAL: Record<Sex, number> = { feminino: 1200, masculino: 1500 };

export function isValidInput(i: Partial<EnergyInput>): i is EnergyInput {
  return (
    !!i.sex && !!i.activity && !!i.goal &&
    typeof i.age === 'number' && i.age >= 15 && i.age <= 100 &&
    typeof i.weight === 'number' && i.weight >= 30 && i.weight <= 300 &&
    typeof i.height === 'number' && i.height >= 120 && i.height <= 230
  );
}

const round10 = (n: number) => Math.round(n / 10) * 10;

export function simulate(i: EnergyInput): EnergyResult {
  const b = bmr(i);
  const tdee = b * ACTIVITY[i.activity].factor;
  const g = GOALS[i.goal];
  let target = tdee * (1 + g.adjust);
  const min = Math.max(MIN_KCAL[i.sex], b);
  const floored = g.adjust < 0 && target < min;
  if (floored) target = min;
  target = round10(target);

  // Proteína por kg; gordura 25% das kcal (mín. 0,6 g/kg); carboidrato completa o resto.
  let protein = Math.round(g.proteinPerKg * i.weight);
  let fat = Math.round(Math.max((target * 0.25) / 9, 0.6 * i.weight));
  let carbs = Math.round((target - protein * 4 - fat * 9) / 4);
  if (carbs < 50) {
    // Pessoas muito pesadas com metas baixas: reduz a proteína para caber.
    carbs = 50;
    protein = Math.max(0, Math.round((target - fat * 9 - carbs * 4) / 4));
  }
  const h = i.height / 100;
  return {
    bmr: Math.round(b),
    tdee: Math.round(tdee),
    target,
    floored,
    bmi: Math.round((i.weight / (h * h)) * 10) / 10,
    macros: { protein, fat, carbs },
    macrosKcal: { protein: protein * 4, fat: fat * 9, carbs: carbs * 4 },
  };
}

export function bmiLabel(bmi: number): string {
  if (bmi < 18.5) return 'abaixo do peso';
  if (bmi < 25) return 'peso adequado';
  if (bmi < 30) return 'sobrepeso';
  if (bmi < 35) return 'obesidade grau I';
  if (bmi < 40) return 'obesidade grau II';
  return 'obesidade grau III';
}

/** Sugestão de distribuição das calorias ao longo do dia. */
export const MEAL_SPLIT: { label: string; pct: number }[] = [
  { label: 'Café da manhã', pct: 0.25 },
  { label: 'Almoço', pct: 0.35 },
  { label: 'Lanche da tarde', pct: 0.15 },
  { label: 'Jantar', pct: 0.25 },
];

/** Alimentos de referência (porção e kcal aproximadas — TACO). */
export const REFERENCE_FOODS: { group: string; items: { name: string; portion: string; kcal: number; protein: number }[] }[] = [
  {
    group: 'Proteínas',
    items: [
      { name: 'Peito de frango grelhado', portion: '100 g', kcal: 159, protein: 32 },
      { name: 'Ovo cozido', portion: '1 unidade (50 g)', kcal: 72, protein: 6 },
      { name: 'Patinho moído', portion: '100 g', kcal: 219, protein: 36 },
      { name: 'Tilápia grelhada', portion: '100 g', kcal: 128, protein: 26 },
      { name: 'Atum em água', portion: '1 lata (120 g)', kcal: 140, protein: 30 },
      { name: 'Whey protein', portion: '1 medidor (30 g)', kcal: 120, protein: 24 },
      { name: 'Iogurte natural', portion: '170 g', kcal: 100, protein: 7 },
      { name: 'Queijo cottage', portion: '2 col. sopa (50 g)', kcal: 50, protein: 6 },
    ],
  },
  {
    group: 'Carboidratos',
    items: [
      { name: 'Arroz branco cozido', portion: '4 col. sopa (100 g)', kcal: 128, protein: 3 },
      { name: 'Batata-doce cozida', portion: '100 g', kcal: 77, protein: 1 },
      { name: 'Pão francês', portion: '1 unidade (50 g)', kcal: 150, protein: 4 },
      { name: 'Aveia em flocos', portion: '2 col. sopa (20 g)', kcal: 79, protein: 3 },
      { name: 'Tapioca', portion: '4 col. sopa de goma (40 g)', kcal: 96, protein: 0 },
      { name: 'Macarrão cozido', portion: '1 escumadeira (100 g)', kcal: 124, protein: 4 },
      { name: 'Feijão cozido', portion: '1 concha (100 g)', kcal: 76, protein: 5 },
      { name: 'Banana prata', portion: '1 unidade', kcal: 85, protein: 1 },
    ],
  },
  {
    group: 'Gorduras e extras',
    items: [
      { name: 'Azeite de oliva', portion: '1 col. sopa (13 ml)', kcal: 117, protein: 0 },
      { name: 'Pasta de amendoim', portion: '1 col. sopa (15 g)', kcal: 90, protein: 4 },
      { name: 'Castanha-do-pará', portion: '2 unidades (8 g)', kcal: 53, protein: 1 },
      { name: 'Abacate', portion: '2 col. sopa (45 g)', kcal: 43, protein: 1 },
      { name: 'Chocolate 70%', portion: '2 quadradinhos (10 g)', kcal: 55, protein: 1 },
      { name: 'Pão de queijo', portion: '1 médio (40 g)', kcal: 145, protein: 2 },
    ],
  },
];
