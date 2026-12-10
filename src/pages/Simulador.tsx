import clsx from 'clsx';
import { Activity as ActivityIcon, Calculator, Flame, Info, Target, UtensilsCrossed } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from '../components/toast';
import { Badge, Button, Card, CardTitle, Chip, Notice, PageHeader, Segmented } from '../components/ui';
import {
  ACTIVITY,
  type Activity,
  type EnergyInput,
  GOALS,
  type Goal,
  MEAL_SPLIT,
  MIN_KCAL,
  REFERENCE_FOODS,
  type Sex,
  bmiLabel,
  isValidInput,
  simulate,
} from '../lib/energy';
import { useStore } from '../store/useStore';

const fmt = (n: number) => n.toLocaleString('pt-BR');
const num = (s: string) => (s.trim() === '' ? undefined : Number(s.replace(',', '.')));

export default function Simulador() {
  const saved = useStore((s) => s.settings.simulator);
  const lastWeight = useStore((s) => [...s.body].reverse().find((b) => b.weight)?.weight);
  const calorieGoal = useStore((s) => s.settings.calorieGoal ?? 0);
  const update = useStore((s) => s.updateSettings);

  const [sex, setSex] = useState<Sex>(saved?.sex ?? 'feminino');
  const [age, setAge] = useState(saved?.age ? String(saved.age) : '');
  const [weight, setWeight] = useState(saved?.weight ? String(saved.weight) : lastWeight ? String(lastWeight) : '');
  const [height, setHeight] = useState(saved?.height ? String(saved.height) : '');
  const [activity, setActivity] = useState<Activity>(saved?.activity ?? 'leve');
  const [goal, setGoal] = useState<Goal>(saved?.goal ?? 'emagrecer');

  const input: Partial<EnergyInput> = { sex, age: num(age), weight: num(weight), height: num(height), activity, goal };
  const valid = isValidInput(input);
  const result = useMemo(() => (valid ? simulate(input as EnergyInput) : null), [valid, sex, age, weight, height, activity, goal]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lembra os dados preenchidos para a próxima visita.
  useEffect(() => {
    if (valid) update({ simulator: input });
  }, [valid, sex, age, weight, height, activity, goal]); // eslint-disable-line react-hooks/exhaustive-deps

  // Comparação rápida entre todos os objetivos.
  const comparison = valid ? (Object.keys(GOALS) as Goal[]).map((g) => ({ g, kcal: simulate({ ...(input as EnergyInput), goal: g }).target })) : [];

  const useAsGoal = () => {
    if (!result) return;
    update({ calorieGoal: result.target });
    toast(`Meta de ${fmt(result.target)} kcal salva! Ela aparece no contador de calorias. 🔥`);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Ferramenta de referência"
        title="Simulador de calorias"
        subtitle="Descubra quantas calorias seu corpo gasta e quanto ingerir para emagrecer, manter o peso ou ganhar massa muscular."
      />
      <Notice tone="sky" className="mb-6" icon={<Info size={14} />}>
        Os valores são estimativas por fórmula (Mifflin-St Jeor) e servem como ponto de partida. Converse com a sua nutricionista antes de mudar o que está no seu plano.
      </Notice>

      <div className="grid gap-6 lg:grid-cols-[24rem_1fr]">
        {/* Dados */}
        <Card className="h-fit">
          <CardTitle icon={<Calculator size={18} />} title="Seus dados" />
          <div className="space-y-4">
            <div>
              <p className="label">Sexo biológico</p>
              <Segmented
                value={sex}
                onChange={setSex}
                options={[
                  { value: 'feminino', label: 'Feminino' },
                  { value: 'masculino', label: 'Masculino' },
                ]}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Field id="sim-age" label="Idade" suffix="anos" value={age} onChange={setAge} />
              <Field id="sim-weight" label="Peso" suffix="kg" value={weight} onChange={setWeight} />
              <Field id="sim-height" label="Altura" suffix="cm" value={height} onChange={setHeight} />
            </div>
            {!valid && (age || weight || height) && <p className="text-xs text-muted">Preencha idade (15–100), peso (30–300 kg) e altura em cm (120–230).</p>}

            <div>
              <p className="label">Nível de atividade</p>
              <div className="space-y-1.5">
                {(Object.keys(ACTIVITY) as Activity[]).map((a) => (
                  <OptionRow key={a} active={activity === a} onClick={() => setActivity(a)} title={ACTIVITY[a].label} detail={ACTIVITY[a].detail} />
                ))}
              </div>
            </div>

            <div>
              <p className="label">Objetivo</p>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(GOALS) as Goal[]).map((g) => (
                  <Chip key={g} active={goal === g} onClick={() => setGoal(g)}>
                    {GOALS[g].label}
                  </Chip>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted">{GOALS[goal].detail}</p>
            </div>
          </div>
        </Card>

        {/* Resultado */}
        <div className="space-y-6">
          {!result ? (
            <Card>
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-butter-50 text-butter-700">
                  <Flame size={28} />
                </div>
                <h3 className="font-display text-lg font-semibold">Preencha seus dados</h3>
                <p className="mt-1 max-w-sm text-sm text-muted">Informe idade, peso e altura para ver quantas calorias ingerir de acordo com o seu objetivo.</p>
              </div>
            </Card>
          ) : (
            <>
              <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-butter-50 via-paper to-sage-50 p-6 sm:p-8">
                <p className="text-sm font-semibold text-butter-700">{GOALS[goal].label}</p>
                <p className="mt-1 font-display text-5xl font-semibold tracking-tight">
                  {fmt(result.target)} <span className="text-xl font-normal text-muted">kcal/dia</span>
                </p>
                <p className="mt-2 text-sm text-ink-soft">
                  Ritmo esperado: <strong>{GOALS[goal].weeklyKg} por semana</strong> (aproximado).
                </p>
                {result.floored && (
                  <p className="mt-2 text-xs text-butter-700">
                    Ajustamos para não ficar abaixo do mínimo seguro ({fmt(Math.max(MIN_KCAL[sex], result.bmr))} kcal). Dietas muito restritivas só com acompanhamento.
                  </p>
                )}
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button onClick={useAsGoal} icon={<Target size={16} />} disabled={calorieGoal === result.target}>
                    {calorieGoal === result.target ? 'Já é a sua meta' : 'Usar como minha meta'}
                  </Button>
                  {calorieGoal > 0 && calorieGoal !== result.target && <span className="text-xs text-muted">Meta atual: {fmt(calorieGoal)} kcal</span>}
                </div>
              </section>

              <div className="grid gap-4 sm:grid-cols-3">
                <Stat label="Metabolismo basal" value={`${fmt(result.bmr)} kcal`} hint="Gasto do corpo em repouso" />
                <Stat label="Gasto diário total" value={`${fmt(result.tdee)} kcal`} hint="Com o seu nível de atividade" />
                <Stat label="IMC" value={result.bmi.toLocaleString('pt-BR')} hint={bmiLabel(result.bmi)} />
              </div>

              <Card>
                <CardTitle icon={<ActivityIcon size={18} />} title="Macronutrientes sugeridos" subtitle={`Proteína: ${GOALS[goal].proteinPerKg.toLocaleString('pt-BR')} g por kg de peso · gordura: ~25% das calorias`} />
                <div className="space-y-3">
                  <Macro label="Proteínas" grams={result.macros.protein} kcal={result.macrosKcal.protein} total={result.target} color="bg-blush-500" />
                  <Macro label="Carboidratos" grams={result.macros.carbs} kcal={result.macrosKcal.carbs} total={result.target} color="bg-butter-500" />
                  <Macro label="Gorduras" grams={result.macros.fat} kcal={result.macrosKcal.fat} total={result.target} color="bg-sage-500" />
                </div>
              </Card>

              <div className="grid gap-6 xl:grid-cols-2">
                <Card>
                  <CardTitle icon={<UtensilsCrossed size={18} />} title="Distribuição no dia" subtitle="Uma sugestão — ajuste à sua rotina." />
                  <ul className="space-y-2 text-sm">
                    {MEAL_SPLIT.map((m) => (
                      <li key={m.label} className="flex items-center justify-between rounded-2xl bg-cream-2/60 px-4 py-2.5">
                        <span className="text-ink-soft">{m.label}</span>
                        <span className="font-semibold">~{fmt(Math.round((result.target * m.pct) / 10) * 10)} kcal</span>
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card>
                  <CardTitle icon={<Target size={18} />} title="Comparar objetivos" subtitle="Com os mesmos dados." />
                  <ul className="space-y-1.5 text-sm">
                    {comparison.map(({ g, kcal }) => (
                      <li key={g}>
                        <button
                          type="button"
                          onClick={() => setGoal(g)}
                          className={clsx('flex w-full items-center justify-between rounded-2xl px-4 py-2 transition', g === goal ? 'bg-sage-100 font-semibold text-sage-800' : 'hover:bg-sage-50')}
                        >
                          <span>{GOALS[g].label}</span>
                          <span>{fmt(kcal)} kcal</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </>
          )}

          <Card>
            <CardTitle icon={<Flame size={18} />} title="Tabela de referência" subtitle="Calorias aproximadas de alimentos comuns (TACO) — vale para qualquer refeição, dentro ou fora do cardápio." />
            <div className="grid gap-5 md:grid-cols-3">
              {REFERENCE_FOODS.map((grp) => (
                <div key={grp.group}>
                  <p className="label">{grp.group}</p>
                  <ul className="divide-y divide-line/70 text-sm">
                    {grp.items.map((f) => (
                      <li key={f.name} className="py-2">
                        <div className="flex justify-between gap-2">
                          <span className="font-medium">{f.name}</span>
                          <span className="shrink-0 font-semibold">{f.kcal} kcal</span>
                        </div>
                        <div className="flex justify-between gap-2 text-xs text-muted">
                          <span>{f.portion}</span>
                          {f.protein > 0 && <Badge tone="neutral">{f.protein} g prot.</Badge>}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field({ id, label, suffix, value, onChange }: { id: string; label: string; suffix: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input id={id} className="input pr-9" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d,.]/g, '').slice(0, 5))} />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[11px] text-muted">{suffix}</span>
      </div>
    </div>
  );
}

function OptionRow({ active, onClick, title, detail }: { active: boolean; onClick: () => void; title: string; detail: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx(
        'flex w-full items-center justify-between rounded-2xl border px-3 py-2 text-left transition',
        active ? 'border-sage-500 bg-sage-50' : 'border-line bg-white hover:border-sage-300',
      )}
    >
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-xs text-muted">{detail}</span>
    </button>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold">{value}</p>
      <p className="text-xs text-ink-soft">{hint}</p>
    </div>
  );
}

function Macro({ label, grams, kcal, total, color }: { label: string; grams: number; kcal: number; total: number; color: string }) {
  const pct = Math.round((kcal / total) * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-ink-soft">{label}</span>
        <span>
          <strong>{fmt(grams)} g</strong> <span className="text-muted">· {fmt(kcal)} kcal · {pct}%</span>
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-cream-2">
        <div className={clsx('h-full rounded-full', color)} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </div>
  );
}
