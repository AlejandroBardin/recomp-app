import { useEffect, useState } from 'react';
import { api } from '../api.js';

const fmt = (value, digits = 0) => Number(value || 0).toLocaleString('es-AR', {
  maximumFractionDigits: digits
});

function MacroLine({ totals }) {
  return (
    <span className="plan-macros">
      {fmt(totals.calories)} kcal · {fmt(totals.protein, 1)} g prot. ·{' '}
      {fmt(totals.carbs, 1)} g carbos · {fmt(totals.fat, 1)} g grasas
    </span>
  );
}

function SupplementModal({ supplement, index, onIndex, onClose }) {
  useEffect(() => {
    const key = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft') onIndex((index - 1 + supplement.images.length) % supplement.images.length);
      if (event.key === 'ArrowRight') onIndex((index + 1) % supplement.images.length);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [index, onClose, onIndex, supplement.images.length]);

  const previous = () => onIndex((index - 1 + supplement.images.length) % supplement.images.length);
  const next = () => onIndex((index + 1) % supplement.images.length);

  return (
    <div className="supp-modal" role="dialog" aria-modal="true" aria-label={`Imágenes de ${supplement.name}`} onClick={onClose}>
      <div className="supp-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="supp-modal-head">
          <div>
            <strong>{supplement.name}</strong>
            <span>{index + 1} de {supplement.images.length}</span>
          </div>
          <button className="supp-close" onClick={onClose} aria-label="Cerrar">×</button>
        </div>
        <div className="supp-modal-image-wrap">
          {supplement.images.length > 1 && <button className="supp-arrow left" onClick={previous} aria-label="Imagen anterior">‹</button>}
          <img src={supplement.images[index]} alt={`${supplement.name}, imagen ${index + 1}`} />
          {supplement.images.length > 1 && <button className="supp-arrow right" onClick={next} aria-label="Imagen siguiente">›</button>}
        </div>
        <div className="supp-dots">
          {supplement.images.map((image, i) => (
            <button key={image} className={i === index ? 'active' : ''} onClick={() => onIndex(i)} aria-label={`Ver imagen ${i + 1}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

function SupplementCard({ supplement, onOpen }) {
  return (
    <article className="card supplement-card">
      <button className="supp-image-btn" onClick={() => onOpen(supplement, 0)} aria-label={`Ampliar imágenes de ${supplement.name}`}>
        <img src={supplement.images[0]} alt={supplement.name} />
        <span>Ver {supplement.images.length} imágenes</span>
      </button>
      <div className="supp-copy">
        <div className="supp-title-row">
          <div>
            <span className="muted">{supplement.brand}</span>
            <h3>{supplement.name}</h3>
          </div>
          <span className="tag">{supplement.time}</span>
        </div>
        <strong className="supp-dose">{supplement.dose}</strong>
        <p className="muted">{supplement.description}</p>
        <ul className="supp-facts">
          {supplement.facts.map((fact) => <li key={fact}>{fact}</li>)}
        </ul>
      </div>
    </article>
  );
}

export default function Plan() {
  const [plan, setPlan] = useState(null);
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(false);
  const [modal, setModal] = useState(null);

  const load = () => api.get('/api/nutrition-plan').then((data) => {
    setPlan(data);
    setForm(data.settings);
  });

  useEffect(() => { load().catch(() => {}); }, []);

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const save = async (event) => {
    event.preventDefault();
    const data = await api.put('/api/nutrition-plan', form);
    setPlan(data);
    setForm(data.settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  if (!plan || !form) return <p className="muted">Cargando plan…</p>;
  const totals = plan.knownDailySubtotal;
  const supp = plan.supplements.totals;

  return (
    <>
      <h1>Plan</h1>

      <section className="card plan-hero">
        <div>
          <span className="muted">Objetivo</span>
          <h2>{plan.profile.objective}</h2>
        </div>
        <div className="tile-grid">
          <div className="tile"><span className="tile-label">Peso actual</span><span className="tile-value">{fmt(plan.profile.weightKg, 1)}</span><span className="tile-hint">kg</span></div>
          <div className="tile"><span className="tile-label">Altura</span><span className="tile-value">{plan.profile.heightCm}</span><span className="tile-hint">cm</span></div>
        </div>
      </section>

      <section className="card">
        <h2>Porciones que alimentan los cálculos</h2>
        <form className="plan-form" onSubmit={save}>
          <div className="row">
            <label>Pollo por día (g)<input type="number" step="1" min="1" value={form.chicken_daily_g} onChange={set('chicken_daily_g')} /></label>
            <label>Pollo por comida (g)<input type="number" step="1" min="1" value={form.chicken_serving_g} onChange={set('chicken_serving_g')} /></label>
          </div>
          <label>
            El pollo se pesa
            <select value={form.chicken_weight_basis} onChange={set('chicken_weight_basis')}>
              <option value="raw">Crudo</option>
              <option value="cooked">Cocido</option>
            </select>
          </label>
          <div className="row">
            <label>Fetas de jamón<input type="number" step="1" min="1" value={form.ham_slices} onChange={set('ham_slices')} /></label>
            <label>Huevos en desayuno<input type="number" step="1" min="1" value={form.breakfast_eggs} onChange={set('breakfast_eggs')} /></label>
          </div>
          <label>Bebida<input value={form.beverage} onChange={set('beverage')} /></label>
          <label>Grasa agregada<input value={form.added_fat} onChange={set('added_fat')} /></label>
          <label>Condimentos<input value={form.seasoning} onChange={set('seasoning')} /></label>
          {!plan.consistency.matches && (
            <p className="note plan-warning">
              Dos porciones suman {fmt(plan.consistency.expectedDailyChickenG)} g, pero declaraste {fmt(plan.consistency.declaredDailyChickenG)} g por día.
            </p>
          )}
          <button className="primary">{saved ? 'Guardado ✓' : 'Guardar porciones'}</button>
        </form>
      </section>

      <section>
        <h2>Comidas</h2>
        <div className="plan-stack">
          {plan.meals.map((meal) => (
            <article className="card" key={meal.id}>
              <h3>{meal.name}</h3>
              {meal.options.map((option) => (
                <div className="meal-option" key={option.id}>
                  <strong>{option.name}</strong>
                  {option.items.map((item) => <span key={`${option.id}-${item.name}`}>{item.name} · {item.detail}</span>)}
                  {option.items.length > 0 && <MacroLine totals={option.totals} />}
                  {option.id === 'shake' && <span className="muted">Sus nutrientes están incluidos en el subtotal de suplementos.</span>}
                  {option.missing.map((missing) => <span className="plan-missing" key={missing}>Falta: {missing}</span>)}
                </div>
              ))}
            </article>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Subtotal diario conocido</h2>
        <div className="tile-grid">
          <div className="tile"><span className="tile-label">Energía</span><span className="tile-value">{fmt(totals.calories)}</span><span className="tile-hint">kcal</span></div>
          <div className="tile"><span className="tile-label">Proteína de alimentos</span><span className="tile-value">{fmt(totals.foodProtein)}</span><span className="tile-hint">g</span></div>
          <div className="tile"><span className="tile-label">Proteína vegetal</span><span className="tile-value">{fmt(totals.proteinPowderG)}</span><span className="tile-hint">g, separada</span></div>
          <div className="tile"><span className="tile-label">Colágeno</span><span className="tile-value">{fmt(totals.collagenG)}</span><span className="tile-hint">g, separado</span></div>
        </div>
        <p className="note">
          Es un subtotal con desayuno de atún y almuerzo de pollo. No incluye cantidades aún desconocidas ni reemplaza el registro real del día.
        </p>
        <ul className="plan-missing-list">{plan.missingForFullTotal.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section>
        <h2>Suplementos</h2>
        <div className="tile-grid plan-total-grid">
          <div className="tile"><span className="tile-label">Cafeína</span><span className="tile-value">{fmt(supp.caffeineMg)}</span><span className="tile-hint">mg</span></div>
          <div className="tile"><span className="tile-label">Magnesio suplementario</span><span className="tile-value">{fmt(supp.magnesiumMg)}</span><span className="tile-hint">mg</span></div>
          <div className="tile"><span className="tile-label">Vitamina C</span><span className="tile-value">{fmt(supp.vitaminCMg)}</span><span className="tile-hint">mg</span></div>
          <div className="tile"><span className="tile-label">Resveratrol</span><span className="tile-value">{fmt(supp.resveratrolMg)}</span><span className="tile-hint">mg</span></div>
        </div>
        <details className="card plan-micro-card">
          <summary>Vitaminas, minerales y otros activos cuantificados</summary>
          <div className="plan-micro-grid">
            {supp.micronutrients.map((nutrient) => (
              <div key={nutrient.label}>
                <span>{nutrient.label}</span>
                <strong>{fmt(nutrient.value, 1)} {nutrient.unit}</strong>
              </div>
            ))}
          </div>
          <p className="muted">Suma de las porciones del protocolo; no incluye alimentos ni ingredientes sin cantidad legible en la etiqueta.</p>
        </details>
        <div className="plan-stack supplements-stack">
          {plan.supplements.schedule.map((item) => (
            <SupplementCard key={item.id} supplement={item} onOpen={(supplement, index) => setModal({ supplement, index })} />
          ))}
        </div>
      </section>

      {modal && (
        <SupplementModal
          supplement={modal.supplement}
          index={modal.index}
          onIndex={(index) => setModal({ ...modal, index })}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}
