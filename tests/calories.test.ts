import { describe, expect, test } from 'vitest';
import { ALL_OPTIONS } from '../src/data/plan/meals';
import { dayKcal, selectionKcal } from '../src/lib/calories';
import { SLOTS, generateDay, groupChoiceIds, resolveSelection, seededRng } from '../src/lib/menu';

describe('calorias', () => {
  test('todo ingrediente com quantidade das opções do plano tem estimativa', () => {
    const missing = new Set<string>();
    for (const o of ALL_OPTIONS) {
      const choices: Record<string, string | string[]> = {};
      for (const g of o.groups) choices[g.id] = g.vegetableSource ? [] : groupChoiceIds(g)[0];
      // testa cada escolha de cada grupo
      for (const g of o.groups) {
        if (g.vegetableSource) continue;
        for (const id of groupChoiceIds(g)) {
          const est = selectionKcal({ optionId: o.id, choices: { ...choices, [g.id]: id } });
          if (est?.partial) missing.add(`${o.id}/${g.id}=${id}`);
        }
      }
      const est = selectionKcal({ optionId: o.id, choices });
      if (est?.partial) missing.add(o.id);
    }
    expect([...missing]).toEqual([]);
  });

  test('refeições geradas ficam numa faixa plausível', () => {
    const rng = seededRng(42);
    for (let i = 0; i < 50; i++) {
      const day = generateDay({ rng });
      for (const s of SLOTS) {
        const est = selectionKcal(day[s]);
        if (!est) continue; // receita sem rendimento informado
        expect(resolveSelection(day[s])).not.toBeNull();
        expect(est.kcal).toBeGreaterThan(50);
        expect(est.kcal).toBeLessThan(1200);
      }
    }
  });

  test('total do dia soma refeições concluídas e extras; "outra coisa" não tem estimativa', () => {
    const day = generateDay({ rng: seededRng(1) });
    const plan = { meals: day, locked: {}, createdAt: 0 };
    const cafe = selectionKcal(day.cafe)!.kcal;
    const k = dayKcal(
      {
        meals: { cafe: { status: 'concluida' }, almoco: { status: 'concluida', other: 'restaurante' }, lanche: { status: 'pulada' } },
        water: [], notes: '', sweetCraving: false, activity: { done: false }, habits: [],
        extraFoods: [{ id: 'x', name: 'pão de queijo', kcal: 120, ts: 0 }],
      },
      plan,
    );
    expect(k.consumed).toBe(cafe + 120);
    expect(k.bySlot.almoco).toBeNull();
    expect(k.bySlot.lanche).toBeUndefined();
  });
});
