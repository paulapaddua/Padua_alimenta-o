import { Flame, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { dayKcal } from '../lib/calories';
import { SLOTS, SLOT_LABEL } from '../lib/menu';
import { useDayLog, useStore } from '../store/useStore';
import { Button, Card, CardTitle, IconButton, ProgressBar } from './ui';

const fmt = (n: number) => n.toLocaleString('pt-BR');

export function CaloriesCard({ date }: { date: string }) {
  const log = useDayLog(date);
  const plan = useStore((s) => s.plans[date]);
  const goal = useStore((s) => s.settings.calorieGoal ?? 0);
  const addExtraFood = useStore((s) => s.addExtraFood);
  const removeExtraFood = useStore((s) => s.removeExtraFood);
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [error, setError] = useState('');

  const k = dayKcal(log, plan);
  const extras = log.extraFoods ?? [];
  const doneSlots = SLOTS.filter((s) => s in k.bySlot);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(kcal.replace(',', '.'));
    if (name.trim().length < 2) return setError('Diga o que você comeu.');
    if (!Number.isFinite(n) || n <= 0 || n > 5000) return setError('Informe as calorias (entre 1 e 5000 kcal).');
    addExtraFood(date, name, n);
    setName('');
    setKcal('');
    setError('');
  };

  return (
    <Card>
      <CardTitle icon={<Flame size={20} className="text-butter-700" />} title="Calorias" subtitle="Estimativa do app — o plano não define calorias." />

      <div className="mb-3 flex items-end justify-between">
        <p className="font-display text-3xl font-semibold text-butter-700">
          {fmt(k.consumed)}
          <span className="ml-1 text-sm font-normal text-muted">{goal ? `/ ${fmt(goal)} kcal` : 'kcal'}</span>
        </p>
        {goal > 0 && <p className="text-sm font-semibold text-butter-700">{Math.round((k.consumed / goal) * 100)}%</p>}
      </div>
      {goal > 0 ? (
        <>
          <ProgressBar value={k.consumed / goal} tone="butter" label="Calorias do dia" />
          <p className="mt-2 text-xs text-muted">
            {k.consumed <= goal ? `Faltam cerca de ${fmt(goal - k.consumed)} kcal para a sua meta.` : `Cerca de ${fmt(k.consumed - goal)} kcal acima da meta — tudo bem, é só um registro.`}
          </p>
        </>
      ) : (
        <p className="text-xs text-muted">
          Sem meta definida.{' '}
          <Link to="/config" className="font-semibold text-sage-700 underline">
            Definir meta
          </Link>
        </p>
      )}

      {(doneSlots.length > 0 || extras.length > 0) && (
        <ul className="mt-4 space-y-1.5 text-sm">
          {doneSlots.map((s) => (
            <li key={s} className="flex justify-between gap-3">
              <span className="text-ink-soft">{SLOT_LABEL[s]}</span>
              <span className="font-semibold">{k.bySlot[s] == null ? <span className="font-normal text-muted">sem estimativa</span> : `${fmt(k.bySlot[s]!)} kcal`}</span>
            </li>
          ))}
          {extras.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3">
              <span className="truncate text-ink-soft">{f.name}</span>
              <span className="flex shrink-0 items-center gap-1 font-semibold">
                {fmt(f.kcal)} kcal
                <IconButton label={`Remover ${f.name}`} className="h-7 w-7" onClick={() => removeExtraFood(date, f.id)}>
                  <Trash2 size={13} />
                </IconButton>
              </span>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="mt-4 space-y-2">
        <p className="label">Adicionar algo fora do cardápio</p>
        <div className="flex gap-2">
          <input className="input min-w-0 flex-1 py-2" placeholder="Ex.: pão de queijo" value={name} onChange={(e) => setName(e.target.value)} aria-label="O que comeu" />
          <input className="input w-24 py-2" placeholder="kcal" inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value)} aria-label="Calorias" />
          <Button type="submit" size="sm" icon={<Plus size={15} />} aria-label="Adicionar" />
        </div>
        {error && <p className="text-xs font-medium text-blush-700">{error}</p>}
      </form>

      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        As refeições do plano marcadas como concluídas entram automaticamente (valores aproximados, tabela TACO). Vegetais à vontade e temperos não são contados.
        {k.planned != null && ` O cardápio planejado para este dia soma cerca de ${fmt(k.planned)} kcal.`}
        {k.partial && ' Algumas refeições não têm estimativa completa.'}
      </p>
    </Card>
  );
}
