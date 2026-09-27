const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'recomp.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'otro',
  met REAL NOT NULL DEFAULT 3,
  unit TEXT NOT NULL DEFAULT 'minutos',
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS exercise_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  exercise_id INTEGER NOT NULL,
  exercise_name TEXT NOT NULL,
  sets INTEGER,
  reps INTEGER,
  minutes REAL,
  calories REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS food_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  name TEXT NOT NULL,
  calories REAL NOT NULL,
  impulsive INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS frequent_foods (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  calories REAL NOT NULL,
  times_used INTEGER NOT NULL DEFAULT 1,
  last_used TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS weight_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL UNIQUE,
  weight REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  height_cm REAL,
  age INTEGER,
  birth_date TEXT,
  sex TEXT,
  activity REAL,
  goal_weight REAL,
  rate_pct REAL,
  objective TEXT
);

-- Configuración del plan alimentario. Es una sola fuente para la pantalla de
-- Plan y para los cálculos: las porciones no quedan repetidas en React.
CREATE TABLE IF NOT EXISTS nutrition_plan (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  chicken_daily_g REAL NOT NULL DEFAULT 1000,
  chicken_serving_g REAL NOT NULL DEFAULT 599,
  chicken_weight_basis TEXT NOT NULL DEFAULT 'raw',
  ham_slices REAL NOT NULL DEFAULT 3,
  breakfast_eggs REAL NOT NULL DEFAULT 1,
  beverage TEXT NOT NULL DEFAULT 'Agua o soda',
  added_fat TEXT NOT NULL DEFAULT 'Sin aceite',
  seasoning TEXT NOT NULL DEFAULT 'Limón y sal marina',
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS habits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  pillar TEXT NOT NULL,
  name TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 10,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS habit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  habit_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE(date, habit_id)
);

CREATE TABLE IF NOT EXISTS anxiety_episodes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  intensity INTEGER NOT NULL DEFAULT 3,
  cause TEXT,
  action TEXT,
  resisted INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

-- Una rutina es un conjunto de ejercicios con su plan (series/reps o minutos).
-- weekday es opcional: con día fijo la app te dice "hoy te toca"; sin día es
-- una lista que elegís cuando querés. Así sirve tanto para quien entrena con
-- una semana armada como para quien va más suelto.
CREATE TABLE IF NOT EXISTS routines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  weekday INTEGER,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS routine_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  routine_id INTEGER NOT NULL,
  exercise_id INTEGER NOT NULL,
  sets INTEGER,
  reps INTEGER,
  minutes REAL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_routine_ex ON routine_exercises (routine_id, sort);

CREATE TABLE IF NOT EXISTS xp_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  pillar TEXT NOT NULL,
  amount INTEGER NOT NULL,
  source TEXT NOT NULL,
  ref_id INTEGER,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_exercise_logs_date ON exercise_logs(date);
CREATE INDEX IF NOT EXISTS idx_food_entries_date ON food_entries(date);
CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(date);
CREATE INDEX IF NOT EXISTS idx_anxiety_date ON anxiety_episodes(date);
CREATE INDEX IF NOT EXISTS idx_xp_events_date ON xp_events(date);
CREATE INDEX IF NOT EXISTS idx_xp_events_pillar ON xp_events(pillar);
`);

const BASE_EXERCISES = [
  { name: 'Dominadas', type: 'tren superior', met: 8, unit: 'series' },
  { name: 'Fondos en silla', type: 'tren superior', met: 5, unit: 'series' },
  { name: 'Flexiones', type: 'tren superior', met: 6, unit: 'series' },
  { name: 'Plancha', type: 'core', met: 3.5, unit: 'minutos' },
  { name: 'Elevación de piernas colgado', type: 'core', met: 4, unit: 'series' },
  { name: 'Bici fija', type: 'cardio bajo impacto', met: 5.5, unit: 'minutos' },
  { name: 'Natación', type: 'cardio bajo impacto', met: 6, unit: 'minutos' },
  { name: 'Isométricos de cuádriceps', type: 'otro', met: 2.5, unit: 'minutos' },
  { name: 'Caminata', type: 'cardio bajo impacto', met: 3.3, unit: 'minutos' }
];

const count = db.prepare('SELECT COUNT(*) AS n FROM exercises').get().n;
if (count === 0) {
  const insert = db.prepare('INSERT INTO exercises (name, type, met, unit) VALUES (?, ?, ?, ?)');
  for (const e of BASE_EXERCISES) insert.run(e.name, e.type, e.met, e.unit);
}

// ---------- Migración de columnas ----------
// CREATE TABLE IF NOT EXISTS no toca una tabla que ya existe, y la base de
// producción ya está creada con datos adentro. Esto agrega columnas nuevas
// una sola vez, sin perder nada.
const agregarColumna = (tabla, columna, definicion) => {
  const existe = db.prepare(`PRAGMA table_info(${tabla})`).all().some((c) => c.name === columna);
  if (!existe) db.exec(`ALTER TABLE ${tabla} ADD COLUMN ${columna} ${definicion}`);
};

agregarColumna('exercises', 'primary_muscles', 'TEXT');
agregarColumna('exercises', 'secondary_muscles', 'TEXT');
agregarColumna('profile', 'birth_date', 'TEXT');
agregarColumna('profile', 'objective', 'TEXT');

// Datos personales y del plan recibidos el 2026-09-27. La migración queda
// registrada para no volver a pisar cambios hechos luego desde la interfaz.
db.exec(`
CREATE TABLE IF NOT EXISTS app_migrations (
  key TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
`);

const PERSONAL_PLAN_MIGRATION = '2026-09-27-personal-plan';
if (!db.prepare('SELECT 1 FROM app_migrations WHERE key = ?').get(PERSONAL_PLAN_MIGRATION)) {
  const applyPersonalPlan = db.transaction(() => {
    db.prepare(`
      INSERT INTO profile (id, height_cm, age, birth_date, activity, rate_pct, objective)
      VALUES (1, 180, 29, '1996-12-14', NULL, 0.5, ?)
      ON CONFLICT(id) DO UPDATE SET
        height_cm = 180,
        age = 29,
        birth_date = '1996-12-14',
        goal_weight = NULL,
        objective = excluded.objective
    `).run('Recomposición corporal (pérdida de grasa) y desinflamación');

    db.prepare(`
      INSERT INTO weight_entries (date, weight) VALUES ('2026-09-27', 99.6)
      ON CONFLICT(date) DO UPDATE SET weight = excluded.weight
    `).run();

    // Se guardan literalmente los dos datos recibidos. Como 599 g por comida
    // no coincide con 1 kg diario, la pantalla lo marca para confirmación.
    db.prepare(`
      INSERT INTO nutrition_plan (
        id, chicken_daily_g, chicken_serving_g, chicken_weight_basis,
        ham_slices, breakfast_eggs, beverage, added_fat, seasoning
      ) VALUES (1, 1000, 599, 'raw', 3, 1, 'Agua o soda', 'Sin aceite', 'Limón y sal marina')
      ON CONFLICT(id) DO NOTHING
    `).run();

    db.prepare('INSERT INTO app_migrations (key) VALUES (?)').run(PERSONAL_PLAN_MIGRATION);
  });
  applyPersonalPlan();
}

// Porción y macros de cada comida. Hasta ahora un registro era nombre + kcal,
// y con eso no se puede decir nada sobre la calidad del déficit: 1730 kcal con
// 150 g de proteína y 1730 kcal sin proteína adelgazan distinto.
//
// `qty` + `unit` es lo que cargaste ("200 g", "3 unidades"); `grams` es el peso
// total cuando se puede saber, para poder recalcular después. Los macros se
// guardan ya resueltos, en gramos: la referencia por 100 g vive en
// frequent_foods, no acá, así un cambio de referencia no reescribe el pasado.
agregarColumna('food_entries', 'qty', 'REAL');
agregarColumna('food_entries', 'unit', 'TEXT');
agregarColumna('food_entries', 'grams', 'REAL');
agregarColumna('food_entries', 'protein', 'REAL');
agregarColumna('food_entries', 'fat', 'REAL');
agregarColumna('food_entries', 'carbs', 'REAL');
agregarColumna('food_entries', 'fiber', 'REAL');

// La referencia nutricional del alimento, para que la próxima vez alcance con
// poner la cantidad. `base_unit` dice a qué se refieren los valores:
// '100g' (por 100 g o 100 ml), 'unidad' (por unidad) o 'porcion' (la porción
// entera, sin cantidad variable).
agregarColumna('frequent_foods', 'base_unit', 'TEXT');
agregarColumna('frequent_foods', 'base_kcal', 'REAL');
agregarColumna('frequent_foods', 'base_protein', 'REAL');
agregarColumna('frequent_foods', 'base_fat', 'REAL');
agregarColumna('frequent_foods', 'base_carbs', 'REAL');
agregarColumna('frequent_foods', 'base_fiber', 'REAL');
// Cómo se llama la unidad cuando `base_unit` es 'unidad': huevo, cucharada,
// lata, feta. Solo para mostrar: "78 kcal por huevo" se lee mejor que
// "78 kcal por unidad".
agregarColumna('frequent_foods', 'base_label', 'TEXT');

// Músculos de los ejercicios base, tomados de free-exercise-db. Solo completa
// los que todavía no los tienen, así corre igual sobre una base ya cargada.
// Un ejercicio propio que no esté en el mapa queda sin músculos hasta que se
// los asignes: no se le inventan.
const { EXERCISE_MUSCLES } = require('./musculos');
const setMusculos = db.prepare('UPDATE exercises SET primary_muscles = ?, secondary_muscles = ? WHERE id = ?');
for (const ex of db.prepare('SELECT id, name, primary_muscles FROM exercises').all()) {
  if (ex.primary_muscles != null) continue;
  const m = EXERCISE_MUSCLES[ex.name];
  if (m) setMusculos.run(JSON.stringify(m.primary), JSON.stringify(m.secondary), ex.id);
}

// Misiones diarias por pilar. El pilar "fisico" suma XP automáticamente
// desde los registros de ejercicio y las bajadas de peso.
const BASE_HABITS = [
  { key: 'agua', pillar: 'alimentacion', name: 'Beber 2 L de agua', xp: 15 },
  { key: 'verduras', pillar: 'alimentacion', name: 'Comer 2+ porciones de verdura', xp: 15 },
  { key: 'cocina', pillar: 'alimentacion', name: 'Cocinar saludable en casa', xp: 20 },
  { key: 'dia-limpio', pillar: 'alimentacion', name: 'Día limpio (nada fuera de hambre real)', xp: 25 },
  { key: 'cama', pillar: 'habitos', name: 'Tender la cama', xp: 10 },
  { key: 'sueno', pillar: 'habitos', name: 'Dormir 7–8 h en horario consistente', xp: 20 },
  { key: 'orden', pillar: 'habitos', name: 'Espacio de trabajo ordenado', xp: 10 },
  { key: 'higiene', pillar: 'habitos', name: 'Autocuidado (ducha, afeitado)', xp: 10 },
  { key: 'oracion', pillar: 'oracion', name: '15 min de oración / meditación', xp: 20 },
  { key: 'lectura', pillar: 'oracion', name: 'Leer un pasaje inspirador', xp: 15 },
  { key: 'servicio', pillar: 'oracion', name: 'Asistir a un servicio', xp: 30 },
  { key: 'tareas', pillar: 'trabajo', name: 'Completar la lista de tareas', xp: 20 },
  { key: 'profundo', pillar: 'trabajo', name: '4 h de trabajo profundo', xp: 30 },
  { key: 'meta', pillar: 'trabajo', name: 'Alcanzar una meta profesional', xp: 50 }
];

const habitCount = db.prepare('SELECT COUNT(*) AS n FROM habits').get().n;
if (habitCount === 0) {
  const insert = db.prepare('INSERT INTO habits (key, pillar, name, xp, sort) VALUES (?, ?, ?, ?, ?)');
  BASE_HABITS.forEach((h, i) => insert.run(h.key, h.pillar, h.name, h.xp, i));
}

// Backfill: el esfuerzo previo a la gamificación también cuenta.
const { exerciseXp, weightXp } = require('./gamify');
const xpCount = db.prepare('SELECT COUNT(*) AS n FROM xp_events').get().n;
if (xpCount === 0) {
  const insertXp = db.prepare(
    'INSERT INTO xp_events (date, pillar, amount, source, ref_id, note) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const l of db.prepare('SELECT * FROM exercise_logs').all()) {
    insertXp.run(l.date, 'fisico', exerciseXp(l.calories), 'exercise', l.id, l.exercise_name);
  }
  let best = null;
  for (const w of db.prepare('SELECT * FROM weight_entries ORDER BY date ASC').all()) {
    if (best != null && w.weight < best) {
      insertXp.run(w.date, 'fisico', weightXp(best, w.weight), 'weight', w.id, `-${(best - w.weight).toFixed(1)} kg`);
    }
    if (best == null || w.weight < best) best = w.weight;
  }
}

module.exports = db;
