import { useCallback, useEffect, useState } from 'react';
import { api, todayStr, fmtDate } from '../api.js';
import WeightChart from '../components/WeightChart.jsx';
import DataCard from '../components/DataCard.jsx';

const ACTIVITY_LEVELS = [
  { value: 1.2, label: 'Sedentario (poco o nada de ejercicio)' },
  { value: 1.375, label: 'Ligero (1–3 días/semana)' },
  { value: 1.55, label: 'Moderado (3–5 días/semana)' },
  { value: 1.725, label: 'Alto (6–7 días/semana)' }
];

const RATES = [
  { value: 0.25, label: '0.25% por semana (muy gradual)' },
  { value: 0.5, label: '0.5% por semana' },
  { value: 0.75, label: '0.75% por semana' },
  { value: 1, label: '1% por semana (máximo razonable)' }
];

// Patrón horario de ansiedad: los picos suelen ser más útiles que el total.
function AnxietyPattern({ stats }) {
  if (!stats) return null;
  const total = stats.total || 0;
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    count: stats.byHour?.find((entry) => entry.hour === hour)?.count || 0
  }));
  const max = Math.max(1, ...hours.map((entry) => entry.count));
  const peak = hours.reduce((best, entry) => (entry.count > best.count ? entry : best), hours[0]);
  const resistedPct = total ? Math.round(((stats.resisted || 0) / total) * 100) : 0;

  return (
    <div className="card">
      <h2>Ansiedad (últimos 30 días)</h2>
      {total === 0 ? (
        <p className="muted">
          Todavía no registraste episodios. Cuando aparezca uno, usá el botón SOS: respirar,
          elegir una acción y registrarlo ya suma XP.
        </p>
      ) : (
        <>
          <div className="tile-grid">
            <div className="tile">
              <span className="tile-label">Episodios</span>
              <span className="tile-value">{total}</span>
              <span className="tile-hint">registrados</span>
            </div>
            <div className="tile">
              <span className="tile-label">Impulsos superados</span>
              <span className="tile-value">{resistedPct}%</span>
              <span className="tile-hint">
                {stats.resisted || 0} de {total}
              </span>
            </div>
            <div className="tile">
              <span className="tile-label">Hora pico</span>
              <span className="tile-value">{peak.hour} h</span>
              <span className="tile-hint">{peak.count} episodios</span>
            </div>
          </div>
          <div
            className="hour-bars"
            role="img"
            aria-label={`Episodios por hora del día. El pico es a las ${peak.hour}.`}
          >
            {hours.map((entry) => (
              <div
                key={entry.hour}
                className={`hour-bar ${entry.count === max && entry.count > 0 ? 'hot' : ''}`}
                style={{ height: `${Math.max(3, (entry.count / max) * 100)}%` }}
                title={`${entry.hour}:00 · ${entry.count}`}
              />
            ))}
          </div>
          <div className="hour-labels">
            <span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>23 h</span>
          </div>
          <p className="note">
            Saber a qué hora aparece te deja preparar la acción antes: agua, caminar o respirar.
          </p>
        </>
      )}
    </div>
  );
}

function DayHistory({ days }) {
  const [open, setOpen] = useState(null);
  if (days.length === 0) return null;

  return (
    <div className="card">
      <h2>Historial día por día</h2>
      <div className="entry-list">
        {days.map((d) => (
          <div key={d.date} className="day-block">
            <button className="day-head" onClick={() => setOpen(open === d.date ? null : d.date)}>
              <div className="entry-main">
                <div className="entry-name">{fmtDate(d.date)}</div>
                <div className="entry-sub">
                  {d.consumed > 0 ? `${d.consumed} kcal` : 'sin comidas'}
                  {d.burned > 0 ? ` · ${d.burned} quemadas` : ''}
                  {d.habits.length > 0 ? ` · ${d.habits.length} misiones` : ''}
                </div>
              </div>
              <div className="day-badges">
                {d.weight != null && <span className="tag">{d.weight} kg</span>}
                {d.anxiety.length > 0 && (
                  <span className="tag">
                    {d.anxiety.every((a) => a.resisted) ? '💪' : '😮‍💨'} {d.anxiety.length}
                  </span>
                )}
                {d.xp > 0 && <span className="day-xp">+{d.xp}</span>}
                <span className="day-caret">{open === d.date ? '▾' : '▸'}</span>
              </div>
            </button>
            {open === d.date && (
              <div className="day-detail">
                {d.foods.length > 0 && (
                  <div className="day-section">
                    <span className="day-section-title">Comidas</span>
                    {d.foods.map((f) => (
                      <div key={f.id} className="day-line">
                        <span>{f.time} · {f.name}{f.impulsive ? ' · fuera de hambre' : ''}</span>
                        <span>{Math.round(f.calories)} kcal</span>
                      </div>
                    ))}
                  </div>
                )}
                {d.exercises.length > 0 && (
                  <div className="day-section">
                    <span className="day-section-title">Ejercicio</span>
                    {d.exercises.map((l) => (
                      <div key={l.id} className="day-line">
                        <span>
                          {l.exercise_name}
                          {l.sets ? ` ${l.sets}×${l.reps ?? '—'}` : ''}
                          {l.minutes ? ` ${l.minutes} min` : ''}
                        </span>
                        <span>~{Math.round(l.calories)} kcal</span>
                      </div>
                    ))}
                  </div>
                )}
                {d.habits.length > 0 && (
                  <div className="day-section">
                    <span className="day-section-title">Misiones</span>
                    {d.habits.map((name) => (
                      <div key={name} className="day-line"><span>✓ {name}</span></div>
                    ))}
                  </div>
                )}
                {d.anxiety.length > 0 && (
                  <div className="day-section">
                    <span className="day-section-title">Ansiedad</span>
                    {d.anxiety.map((a) => (
                      <div key={a.id} className="day-line">
                        <span>
                          {a.time} · intensidad {a.intensity}
                          {a.cause ? ` · ${a.cause}` : ''}
                        </span>
                        <span>{a.resisted ? 'superado 💪' : 'cayó'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Progress() {
  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [weights, setWeights] = useState([]);
  const [energy, setEnergy] = useState(null);
  const [anxiety, setAnxiety] = useState(null);
  const [days, setDays] = useState([]);
  const [form, setForm] = useState(null);
  const [newWeight, setNewWeight] = useState('');
  const [weightDate, setWeightDate] = useState(todayStr());
  const [savedMsg, setSavedMsg] = useState(false);

  const refresh = useCallback(() => {
    api.get('/api/profile').then((p) => {
      setProfile(p);
      setForm({
        height_cm: p?.height_cm ?? '',
        age: p?.age ?? '',
        sex: p?.sex ?? 'M',
        activity: p?.activity ?? 1.375,
        goal_weight: p?.goal_weight ?? '',
        rate_pct: p?.rate_pct ?? 0.75
      });
    });
    api.get('/api/summary').then(setSummary).catch(() => {});
    api.get('/api/weights').then(setWeights).catch(() => {});
    api.get('/api/energy?days=30').then(setEnergy).catch(() => {});
    api.get('/api/anxiety?days=30').then(setAnxiety).catch(() => {});
    api.get('/api/days?limit=60').then(setDays).catch(() => {});
  }, []);

  useEffect(refresh, [refresh]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const saveProfile = async (e) => {
    e.preventDefault();
    await api.put('/api/profile', form);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
    refresh();
  };

  const addWeight = async (e) => {
    e.preventDefault();
    if (!newWeight) return;
    await api.post('/api/weights', { date: weightDate, weight: Number(newWeight) });
    setNewWeight('');
    refresh();
  };

  const t = summary?.targets;

  return (
    <>
      <h1>Progreso</h1>

      <div className="card">
        <h2>Peso</h2>
        <WeightChart entries={weights} goal={profile?.goal_weight} />
        <form className="row" onSubmit={addWeight}>
          <label>
            Fecha
            <input type="date" value={weightDate} onChange={(e) => setWeightDate(e.target.value)} />
          </label>
          <label style={{ flex: '0 0 90px' }}>
            kg
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="20"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              placeholder="0.0"
            />
          </label>
          <button className="primary shrink" disabled={!newWeight}>
            Guardar
          </button>
        </form>
        {weights.length > 0 ? (
          <details>
            <summary className="muted" style={{ cursor: 'pointer' }}>
              Ver todos los registros ({weights.length})
            </summary>
            <div className="entry-list">
              {[...weights].reverse().map((w) => (
                <div className="entry" key={w.id}>
                  <div className="entry-main">
                    <div className="entry-name">{w.weight} kg</div>
                    <div className="entry-sub">{fmtDate(w.date)}</div>
                  </div>
                  <button
                    className="entry-del"
                    aria-label="Borrar"
                    onClick={() => api.del(`/api/weights/${w.id}`).then(refresh)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </div>

      {t ? (
        <div className="card">
          <h2>Tus números</h2>
          <div className="tile-grid">
            <div className="tile">
              <span className="tile-label">TMB (Mifflin-St Jeor)</span>
              <span className="tile-value">{t.bmr}</span>
              <span className="tile-hint">kcal en reposo</span>
            </div>
            <div className="tile">
              <span className="tile-label">Gasto diario total</span>
              <span className="tile-value">{t.tdee}</span>
              <span className="tile-hint">kcal con actividad</span>
            </div>
            <div className="tile">
              <span className="tile-label">Déficit sugerido</span>
              <span className="tile-value">{t.dailyDeficit}</span>
              <span className="tile-hint">≈ {t.weeklyLossKg} kg/semana</span>
            </div>
            <div className="tile">
              <span className="tile-label">Calorías objetivo</span>
              <span className="tile-value">{t.targetCalories}</span>
              <span className="tile-hint">kcal por día</span>
            </div>
          </div>
          {t.belowBmr ? (
            <p className="note">
              El objetivo quedó por debajo de tu TMB. Puede ser sostenible por poco tiempo, pero
              considerá un ritmo más gradual.
            </p>
          ) : null}
        </div>
      ) : (
        <p className="note">Completá tu perfil y cargá al menos un peso para ver tus cálculos.</p>
      )}

      {energy?.available && energy.daysCounted > 0 ? (
        <div className="card">
          <h2>Quema de grasa (últimos 30 días)</h2>
          <div className="tile-grid">
            <div className="tile">
              <span className="tile-label">Balance acumulado</span>
              <span className="tile-value">{energy.totalBalance > 0 ? '+' : ''}{energy.totalBalance}</span>
              <span className="tile-hint">kcal en {energy.daysCounted} días registrados</span>
            </div>
            <div className="tile">
              <span className="tile-label">Grasa estimada</span>
              <span className="tile-value">
                {energy.fatKg >= 0 ? '−' : '+'}{Math.abs(energy.fatKg).toFixed(2)}
              </span>
              <span className="tile-hint">kg (1 kg ≈ {energy.kcalPerKg} kcal)</span>
            </div>
            <div className="tile">
              <span className="tile-label">Promedio diario</span>
              <span className="tile-value">{energy.avgBalance > 0 ? '+' : ''}{energy.avgBalance}</span>
              <span className="tile-hint">
                {energy.avgBalance < 0
                  ? `≈ ${Math.round(-energy.avgBalance / (energy.kcalPerKg / 1000))} g de grasa/día`
                  : 'kcal por día'}
              </span>
            </div>
            <div className="tile">
              <span className="tile-label">Báscula</span>
              <span className="tile-value">
                {energy.scaleChangeKg != null
                  ? `${energy.scaleChangeKg > 0 ? '+' : ''}${energy.scaleChangeKg}`
                  : '—'}
              </span>
              <span className="tile-hint">kg reales en el período</span>
            </div>
          </div>
          <details>
            <summary className="muted" style={{ cursor: 'pointer' }}>
              Ver balance día por día
            </summary>
            <div className="entry-list">
              {[...energy.days].reverse().map((d) => (
                <div className="entry" key={d.date}>
                  <div className="entry-main">
                    <div className="entry-name">{fmtDate(d.date)}</div>
                    <div className="entry-sub">
                      comió {d.consumed} · gasto {d.tdee}{d.burned ? ` + ${d.burned} ejercicio` : ''}
                    </div>
                  </div>
                  <span className="entry-kcal" style={d.balance < 0 ? { color: 'var(--accent)' } : {}}>
                    {d.balance > 0 ? '+' : ''}{d.balance} kcal
                  </span>
                </div>
              ))}
            </div>
          </details>
          <p className="note">
            La estimación usa 7700 kcal por kg de tejido adiposo (la grasa pura ronda las 9000
            kcal/kg, pero el tejido que ves en la báscula es ~87% grasa). Solo cuentan los días
            con comida registrada, y la báscula puede diferir por agua y glucógeno.
          </p>
        </div>
      ) : null}

      <AnxietyPattern stats={anxiety?.stats} />

      <DayHistory days={days} />

      <form className="card" onSubmit={saveProfile}>
        <h2>Perfil</h2>
        {form ? (
          <>
            <div className="row">
              <label>
                Altura (cm)
                <input type="number" inputMode="numeric" min="100" value={form.height_cm} onChange={set('height_cm')} />
              </label>
              <label>
                Edad
                <input type="number" inputMode="numeric" min="10" value={form.age} onChange={set('age')} />
              </label>
              <label>
                Sexo
                <select value={form.sex} onChange={set('sex')}>
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                </select>
              </label>
            </div>
            <label>
              Nivel de actividad general
              <select value={form.activity} onChange={set('activity')}>
                {ACTIVITY_LEVELS.map((a) => (
                  <option key={a.value} value={a.value}>{a.label}</option>
                ))}
              </select>
            </label>
            <div className="row">
              <label>
                Peso objetivo (kg)
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="30"
                  value={form.goal_weight}
                  onChange={set('goal_weight')}
                />
              </label>
              <label>
                Ritmo de pérdida
                <select value={form.rate_pct} onChange={set('rate_pct')}>
                  {RATES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <button className="primary">{savedMsg ? 'Guardado ✓' : 'Guardar perfil'}</button>
          </>
        ) : null}
      </form>

      <DataCard onImported={refresh} />
    </>
  );
}
