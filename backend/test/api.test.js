// Tests de integración de la API. Levantan el server real contra una DB
// temporal (nunca la de desarrollo) y recorren el flujo completo de la app.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(os.tmpdir(), `recomp-test-${process.pid}.db`);
const PORT = 3400 + (process.pid % 200);
const BASE = `http://127.0.0.1:${PORT}`;

let child;

async function request(method, endpoint, body) {
  const res = await fetch(`${BASE}${endpoint}`, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await res.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }
  return { status: res.status, body: parsed, headers: res.headers };
}

const get = (endpoint) => request('GET', endpoint);
const post = (endpoint, body) => request('POST', endpoint, body);
const put = (endpoint, body) => request('PUT', endpoint, body);
const patch = (endpoint, body) => request('PATCH', endpoint, body);
const del = (endpoint) => request('DELETE', endpoint);

const characterTotal = async () => (await get('/api/character')).body.totalXp;

before(async () => {
  for (const suffix of ['', '-shm', '-wal']) {
    fs.rmSync(`${DB_PATH}${suffix}`, { force: true });
  }
  child = spawn(process.execPath, ['src/server.js'], {
    cwd: ROOT,
    env: { ...process.env, DB_PATH, PORT: String(PORT), NODE_ENV: 'test' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stderr.on('data', (chunk) => process.stderr.write(chunk));

  const deadline = Date.now() + 15000;
  for (;;) {
    if (child.exitCode != null) throw new Error(`El server murió con código ${child.exitCode}`);
    try {
      const res = await fetch(`${BASE}/up`);
      if (res.ok) break;
    } catch {
      /* todavía no acepta conexiones */
    }
    if (Date.now() > deadline) throw new Error('El server no arrancó a tiempo');
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
});

after(async () => {
  if (child && child.exitCode == null) {
    child.kill('SIGTERM');
    await new Promise((resolve) => child.once('exit', resolve));
  }
  for (const suffix of ['', '-shm', '-wal']) {
    fs.rmSync(`${DB_PATH}${suffix}`, { force: true });
  }
});

test('healthcheck', async () => {
  const res = await get('/up');
  assert.equal(res.status, 200);
  assert.equal(res.body, 'OK');
});

test('catálogo base de ejercicios', async () => {
  const res = await get('/api/exercises');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.length >= 9);
  assert.ok(res.body.every((exercise) => exercise.active === 1));
});

test('un endpoint de API inexistente responde JSON 404', async () => {
  const res = await get('/api/no-existe');
  assert.equal(res.status, 404);
  assert.equal(typeof res.body.error, 'string');
});

test('perfil: vacío, guardado y límites del ritmo', async () => {
  assert.equal((await get('/api/profile')).body, null);

  const saved = await put('/api/profile', {
    height_cm: 180,
    age: 30,
    sex: 'M',
    activity: 1.5,
    goal_weight: 80,
    rate_pct: 0.75
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.height_cm, 180);

  // el ritmo queda acotado a 0.25–1 % semanal
  const clamped = await put('/api/profile', { ...saved.body, rate_pct: 5 });
  assert.equal(clamped.body.rate_pct, 1);
  await put('/api/profile', { ...saved.body, rate_pct: 0.75 });
});

test('pesos: alta, nuevo mínimo histórico y XP', async () => {
  const before = await characterTotal();

  const first = await post('/api/weights', { date: '2026-01-01', weight: 100 });
  assert.equal(first.status, 200);
  assert.equal(first.body.xp, 0);

  const second = await post('/api/weights', { date: '2026-01-08', weight: 99 });
  assert.equal(second.body.xp, 100);

  const third = await post('/api/weights', { date: '2026-01-15', weight: 99.5 });
  assert.equal(third.body.xp, 0, 'no es un nuevo mínimo: no da XP');

  const after = await characterTotal();
  assert.equal(after - before, 100);

  assert.equal((await post('/api/weights', { weight: -5 })).status, 400);
  const weights = await get('/api/weights');
  assert.equal(weights.body.length, 3);
});

test('resumen: cálculos Mifflin-St Jeor con el último peso', async () => {
  const res = await get('/api/summary');
  assert.equal(res.status, 200);
  assert.equal(res.body.weight, 99.5);
  // 10*99.5 + 6.25*180 - 5*30 + 5 = 1975
  assert.equal(res.body.targets.bmr, 1975);
  assert.equal(res.body.targets.tdee, 2963);
  assert.equal(res.body.targets.weeklyLossKg, 0.75);
});

test('ejercicio: cálculo de kcal, XP y reversión al borrar', async () => {
  const exercises = (await get('/api/exercises')).body;
  const flexiones = exercises.find((exercise) => exercise.name === 'Flexiones');
  assert.ok(flexiones);

  const before = await characterTotal();
  const log = await post('/api/logs', {
    exercise_id: flexiones.id,
    sets: 3,
    reps: 10,
    date: '2026-01-16'
  });
  assert.equal(log.status, 200);
  assert.ok(log.body.calories > 0);
  assert.equal(log.body.xp, 10);
  assert.equal(await characterTotal(), before + 10);

  assert.equal((await post('/api/logs', { exercise_id: 999999 })).status, 404);

  await del(`/api/logs/${log.body.id}`);
  assert.equal(await characterTotal(), before, 'borrar devuelve la XP');

  const history = await get('/api/logs/history');
  assert.equal(history.status, 200);
  assert.ok(Array.isArray(history.body));
});

test('comidas: alta, sugerencias sin acentos, patrones y borrado', async () => {
  const res = await post('/api/food', {
    date: '2026-01-16',
    time: '08:30',
    name: 'Café con leche',
    calories: 80
  });
  assert.equal(res.status, 200);

  const impulsive = await post('/api/food', {
    date: '2026-01-16',
    time: '23:10',
    name: 'Galletitas',
    calories: 240,
    impulsive: true
  });
  assert.equal(impulsive.body.impulsive, 1);

  const suggest = await get('/api/foods/suggest?q=cafe');
  assert.equal(suggest.status, 200);
  assert.ok(suggest.body.some((food) => food.name === 'Café con leche'));

  const patterns = await get('/api/food/patterns');
  assert.equal(patterns.body.total, 1);
  assert.deepEqual(patterns.body.byHour, [{ hour: 23, count: 1 }]);

  const patched = await patch(`/api/food/${impulsive.body.id}`, { impulsive: false });
  assert.equal(patched.body.impulsive, 0);
  assert.equal((await get('/api/food/patterns')).body.total, 0);

  assert.equal((await post('/api/food', { name: '', calories: 10 })).status, 400);
  assert.equal((await post('/api/food', { name: 'X', calories: 'muchas' })).status, 400);

  assert.equal((await del(`/api/food/${res.body.id}`)).status, 200);
});

test('historial día por día', async () => {
  await post('/api/food', { date: '2026-01-17', time: '12:00', name: 'Arroz', calories: 300 });
  const res = await get('/api/days?limit=10');
  assert.equal(res.status, 200);
  const day = res.body.find((entry) => entry.date === '2026-01-17');
  assert.ok(day, 'el día con datos aparece en el historial');
  assert.equal(day.consumed, 300);
  assert.equal(day.foods.length, 1);
});

test('misiones: tildar suma XP, destildar la revierte', async () => {
  const habits = (await get('/api/habits')).body;
  const water = habits.find((habit) => habit.key === 'agua');
  assert.ok(water, 'existe la misión base de agua');

  const before = await characterTotal();
  const on = await post(`/api/habits/${water.id}/toggle`, { date: '2026-01-16' });
  assert.deepEqual(on.body, { done: true, xp: water.xp });
  assert.equal(await characterTotal(), before + water.xp);

  const off = await post(`/api/habits/${water.id}/toggle`, { date: '2026-01-16' });
  assert.deepEqual(off.body, { done: false, xp: 0 });
  assert.equal(await characterTotal(), before);

  const custom = await post('/api/habits', { name: 'Caminar 20 min', pillar: 'fisico', xp: 999 });
  assert.equal(custom.body.xp, 100, 'la XP de una misión propia queda acotada');
  await del(`/api/habits/${custom.body.id}`);
});

test('ansiedad: XP distinta si se resistió, stats y borrado', async () => {
  const before = await characterTotal();
  const episode = await post('/api/anxiety', {
    date: '2026-01-16',
    time: '23:10',
    intensity: 4,
    cause: 'Ansiedad nocturna',
    action: 'Respirar',
    resisted: true
  });
  assert.equal(episode.status, 200);
  assert.equal(episode.body.xp, 25);
  assert.equal(await characterTotal(), before + 25);

  const stats = await get('/api/anxiety');
  assert.equal(stats.body.stats.total, 1);
  assert.deepEqual(stats.body.stats.byHour, [{ hour: 23, count: 1 }]);

  await del(`/api/anxiety/${episode.body.id}`);
  assert.equal(await characterTotal(), before);

  const logged = await post('/api/anxiety', { intensity: 9, resisted: false });
  assert.equal(logged.body.intensity, 5, 'la intensidad queda acotada a 1–5');
  assert.equal(logged.body.xp, 5);
  await del(`/api/anxiety/${logged.body.id}`);
});

test('personaje: nivel, rangos, tiers y racha', async () => {
  const res = await get('/api/character');
  assert.equal(res.status, 200);
  const character = res.body;
  assert.ok(character.level >= 1);
  assert.equal(character.rank, 'Pordiosero');
  assert.ok(character.pillars.fisico.xp >= 100);
  assert.ok(character.body.tier >= 0 && character.body.tier <= 20);
  assert.ok(character.spirit.tier >= 0 && character.spirit.tier <= 10);
  assert.ok(character.gear.tier >= 1 && character.gear.tier <= 6);
  assert.ok(Array.isArray(character.accessories));
});

test('export: estructura versionada y descarga', async () => {
  const res = await get('/api/export');
  assert.equal(res.status, 200);
  assert.equal(res.body.format, 'recomp-export');
  assert.equal(res.body.version, 1);
  assert.match(res.headers.get('content-disposition'), /attachment/);
  assert.ok(Array.isArray(res.body.data.weight_entries));
  assert.equal(res.body.data.weight_entries.length, 3);
});

test('import: reemplaza los datos y valida el formato', async () => {
  const exported = (await get('/api/export')).body;

  assert.equal((await post('/api/import', { format: 'recomp-export' })).status, 400, 'sin modo replace');
  assert.equal(
    (await post('/api/import?mode=replace', { format: 'otro', version: 1, data: {} })).status,
    400
  );
  assert.equal(
    (await post('/api/import?mode=replace', { format: 'recomp-export', version: 99, data: {} })).status,
    400
  );
  assert.equal(
    (await post('/api/import?mode=replace', {
      format: 'recomp-export',
      version: 1,
      data: { weight_entries: 'no-es-un-array' }
    })).status,
    400
  );

  const imported = await post('/api/import?mode=replace', exported);
  assert.equal(imported.status, 200);
  assert.equal(imported.body.counts.weight_entries, 3);

  const weights = (await get('/api/weights')).body;
  assert.equal(weights.length, 3);
  assert.equal(weights.at(-1).weight, 99.5);
});

test('import inválido no destruye los datos existentes (rollback)', async () => {
  const bad = {
    format: 'recomp-export',
    version: 1,
    data: {
      weight_entries: [
        { id: 1, date: '2026-02-01', weight: 90 },
        { id: 2, date: '2026-02-01', weight: 91 } // viola UNIQUE(date)
      ]
    }
  };
  const res = await post('/api/import?mode=replace', bad);
  assert.equal(res.status, 400);
  assert.ok((await get('/api/weights')).body.length >= 3, 'la DB quedó intacta');
});
