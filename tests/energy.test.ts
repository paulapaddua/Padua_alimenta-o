import { describe, expect, test } from 'vitest';
import { bmr, isValidInput, simulate } from '../src/lib/energy';

describe('simulador de calorias', () => {
  test('TMB pela Mifflin-St Jeor', () => {
    // 10*70 + 6.25*165 - 5*30 - 161 = 1420.25
    expect(bmr({ sex: 'feminino', age: 30, weight: 70, height: 165 })).toBeCloseTo(1420.25);
    expect(bmr({ sex: 'masculino', age: 30, weight: 80, height: 180 })).toBeCloseTo(1780);
  });

  test('objetivos ajustam o gasto total e macros fecham com a meta', () => {
    const base = { sex: 'feminino', age: 30, weight: 70, height: 165, activity: 'moderado' } as const;
    const manter = simulate({ ...base, goal: 'manter' });
    const emagrecer = simulate({ ...base, goal: 'emagrecer' });
    const hiper = simulate({ ...base, goal: 'hipertrofia' });
    expect(manter.target).toBe(Math.round((1420.25 * 1.55) / 10) * 10);
    expect(emagrecer.target).toBeLessThan(manter.target);
    expect(hiper.target).toBeGreaterThan(manter.target);
    for (const r of [manter, emagrecer, hiper]) {
      const sum = r.macrosKcal.protein + r.macrosKcal.carbs + r.macrosKcal.fat;
      expect(Math.abs(sum - r.target)).toBeLessThan(15);
    }
    expect(hiper.macros.protein).toBe(140);
  });

  test('não fica abaixo do mínimo seguro', () => {
    const r = simulate({ sex: 'feminino', age: 60, weight: 48, height: 150, activity: 'sedentario', goal: 'emagrecer' });
    expect(r.target).toBeGreaterThanOrEqual(1200);
    expect(r.floored).toBe(true);
  });

  test('valida entradas', () => {
    expect(isValidInput({ sex: 'feminino', age: 30, weight: 70, height: 1.65, activity: 'leve', goal: 'manter' })).toBe(false);
    expect(isValidInput({ sex: 'feminino', age: 30, weight: 70, height: 165, activity: 'leve', goal: 'manter' })).toBe(true);
  });
});
