const { ALIMENTOS_BASE } = require('./alimentos-base');

const porNombre = new Map(ALIMENTOS_BASE.map((a) => [a.name, a]));
const redondear = (n) => Math.round(n * 10) / 10;

function desdeGramos(name, grams, label = null) {
  const ref = porNombre.get(name);
  if (!ref || !Number.isFinite(Number(grams))) return null;
  const factor = Number(grams) / 100;
  return {
    name: label || name,
    detail: `${redondear(Number(grams))} g`,
    calories: redondear(ref.kcalPer100g * factor),
    protein: redondear(ref.protein * factor),
    fat: redondear(ref.fat * factor),
    carbs: redondear(ref.carbs * factor),
    fiber: redondear(ref.fiber * factor)
  };
}

function desdeUnidades(name, qty, label = null) {
  const ref = porNombre.get(name);
  if (!ref?.unidad || !Number.isFinite(Number(qty))) return null;
  const factor = Number(qty);
  return {
    name: label || name,
    detail: `${redondear(factor)} ${ref.unidad.nombre}${factor === 1 ? '' : 's'}`,
    calories: redondear(ref.unidad.kcal * factor),
    protein: redondear(ref.unidad.protein * factor),
    fat: redondear(ref.unidad.fat * factor),
    carbs: redondear(ref.unidad.carbs * factor),
    fiber: redondear(ref.unidad.fiber * factor)
  };
}

function total(items) {
  const ok = items.filter(Boolean);
  return ['calories', 'protein', 'fat', 'carbs', 'fiber'].reduce((acc, key) => {
    acc[key] = redondear(ok.reduce((sum, item) => sum + (Number(item[key]) || 0), 0));
    return acc;
  }, {});
}

const SUPPLEMENTS = [
  {
    id: 'coconut', time: 'Mañana', brand: 'Bio Nativa', name: 'Aceite de coco extra virgen',
    dose: '1 cucharada (13 g)', calories: 120, fat: 14,
    description: 'Aceite de coco extra virgen. Se cuenta como suplemento del pre-entreno, no como aceite agregado a las comidas.',
    images: ['/supplements/coconut-front.png', '/supplements/coconut-label.png'],
    facts: ['120 kcal', '14 g de grasas totales', '≈13 g de grasas saturadas']
  },
  {
    id: 'friction', time: 'Mañana', brand: 'One Fit Nutrition', name: 'Friction 3.2',
    dose: '1 scoop (≈5 g)', calories: 13.5, protein: 3, caffeineMg: 100,
    description: 'La etiqueta informa la porción completa en 2 scoops. El plan usa la mitad de esa porción.',
    images: ['/supplements/friction-front.png', '/supplements/friction-label.png'],
    facts: ['≈100 mg de cafeína', '≈1.600 mg de beta-alanina', '≈1.000 mg de arginina', '≈375 mg de taurina', '≈400 mg de té verde', '≈3 g de mezcla proteica/aminoacídica']
  },
  {
    id: 'multivitamin', time: 'Mañana', brand: 'ENA', name: 'Multi Vitamin',
    dose: '1 comprimido', caffeineMg: 100, magnesiumMg: 100, ironMg: 18.6,
    vitaminCMg: 30, vitaminEMg: 6, vitaminDMcg: 5, vitaminB1Mg: 10,
    vitaminB2Mg: 10, vitaminB3Mg: 5, vitaminB5Mg: 5, vitaminB6Mg: 10,
    biotinMcg: 300, folateMcgDfe: 400, vitaminB12Mcg: 5, zincMg: 5, seleniumMcg: 20,
    description: 'Multivitamínico con cafeína. No es un producto libre de estimulantes.',
    images: ['/supplements/multivitamin-front.png', '/supplements/multivitamin-label.png'],
    facts: ['100 mg de cafeína', '100 mg de magnesio', '18,6 mg de hierro', '30 mg de vitamina C', '6 mg de vitamina E', '5 μg de vitamina D', 'B1 10 mg · B2 10 mg · B3 5 mg · B5 5 mg · B6 10 mg', 'Biotina 300 μg · folato 400 μg DFE · B12 5 μg', '5 mg de zinc · 20 μg de selenio']
  },
  {
    id: 'creatine', time: 'Mañana', brand: 'One Fit Nutrition', name: 'Creatina micronizada',
    dose: '1 scoop (5 g)', creatineG: 5, vitaminCMg: 14,
    description: 'Monohidrato de creatina con vitamina C. La etiqueta indica mezclar con 200 ml de agua o jugo.',
    images: ['/supplements/creatine-front.png', '/supplements/creatine-label.png', '/supplements/creatine-directions.png'],
    facts: ['5 g de monohidrato de creatina', '14 mg de vitamina C', '0 kcal declaradas']
  },
  {
    id: 'omega', time: 'Almuerzo', brand: 'Raffo', name: 'Regulip 1000 · Omega-3',
    dose: '1 cápsula', calories: 10.4, fat: 1.1, fishOilMg: 1000,
    description: 'Aceite de pescado. El envase declara al menos 30% de ácidos grasos poliinsaturados omega-3, sin separar EPA y DHA.',
    images: ['/supplements/omega-front.png', '/supplements/omega-label.png'],
    facts: ['1.000 mg de aceite de pescado', 'Al menos 30% de omega-3', 'EPA y DHA: no declarados por separado']
  },
  {
    id: 'turmeric', time: 'Almuerzo', brand: 'Geonat', name: 'Cúrcuma Plus',
    dose: '1 cápsula', vitaminEMg: 20,
    description: 'Fórmula con extractos de cúrcuma, jengibre, canela y pimienta negra.',
    images: ['/supplements/turmeric-front.png', '/supplements/turmeric-label.png'],
    facts: ['500 mg de cúrcuma', '200 mg de jengibre', '100 mg de canela', '10 mg de pimienta negra', '20 mg de vitamina E']
  },
  {
    id: 'protein', time: 'Merienda', brand: 'Gold Nutrition', name: 'Vegetal Protein Isolate',
    dose: '1 scoop (35 g)', calories: 122, protein: 30, fat: 1, vitaminB12Mcg: 20,
    description: 'Proteína vegetal aislada de arveja y soja, libre de lactosa. La etiqueta también declara vitamina B12.',
    images: ['/supplements/protein-front.png', '/supplements/protein-label.png'],
    facts: ['122 kcal', '30 g de proteína', '0 g de carbohidratos', '1 g de grasas', '20 μg de vitamina B12']
  },
  {
    id: 'collagen', time: 'Merienda', brand: 'Star Nutrition', name: 'Collagen · Colágeno hidrolizado',
    dose: '1 porción (10,5 g)', calories: 44, collagenG: 10, carbs: 1, vitaminCMg: 15,
    resveratrolMg: 500, hyaluronicAcidMg: 2.5, coq10Mg: 2.5,
    description: 'Péptidos de colágeno con resveratrol, ácido hialurónico, coenzima Q10 y vitamina C. Se registra separado de la proteína alimentaria completa.',
    images: ['/supplements/collagen-front.png', '/supplements/collagen-label.png'],
    facts: ['10 g de colágeno hidrolizado', '44 kcal', '500 mg de resveratrol', '15 mg de vitamina C', '2,5 mg de ácido hialurónico', '2,5 mg de coenzima Q10']
  },
  {
    id: 'vitamin-c', time: 'Merienda', brand: 'One Fit Nutrition', name: 'Vitamina C',
    dose: '1 g de vitamina C', vitaminCMg: 1000,
    description: 'El plan usa 1 g de vitamina C, aunque la porción completa de etiqueta es 2,5 g de producto.',
    images: ['/supplements/vitamin-c-front.png', '/supplements/vitamin-c-label.png'],
    facts: ['1.000 mg de vitamina C en el plan', '0 kcal declaradas', 'La etiqueta declara 1 g de fibra por porción completa de producto']
  },
  {
    id: 'magnesium', time: 'Noche', brand: 'Star Nutrition', name: 'Citrato de magnesio',
    dose: '1 porción (3,5 g)', magnesiumMg: 397,
    description: 'Citrato de magnesio en polvo. Sumado al multivitamínico, el plan llega a 497 mg de magnesio suplementario.',
    images: ['/supplements/magnesium-front.png', '/supplements/magnesium-label.png'],
    facts: ['3,5 g de citrato de magnesio', '397 mg de magnesio elemental', '153% VD declarado']
  },
  {
    id: 'ashwagandha', time: 'Noche', brand: 'Swanson', name: 'Ashwagandha Extract',
    dose: '2 cápsulas', ashwagandhaMg: 900, withanolidesMg: 22.5,
    description: 'Extracto de raíz estandarizado a un mínimo de 2,5% de withanólidos. El plan duplica la porción de etiqueta.',
    images: ['/supplements/ashwagandha-front.png', '/supplements/ashwagandha-label.png'],
    facts: ['900 mg de extracto', '≥22,5 mg de withanólidos', '2 cápsulas del plan = 2 porciones de etiqueta']
  }
];

function option(id, name, items, missing = []) {
  return { id, name, items: items.filter(Boolean), totals: total(items), missing };
}

function suplementoTotales() {
  const sum = (key) => redondear(SUPPLEMENTS.reduce((n, s) => n + (Number(s[key]) || 0), 0));
  const totals = {
    calories: sum('calories'),
    proteinPowderG: 30,
    collagenG: sum('collagenG'),
    aminoBlendG: 3,
    caffeineMg: sum('caffeineMg'),
    creatineG: sum('creatineG'),
    fishOilMg: sum('fishOilMg'),
    magnesiumMg: sum('magnesiumMg'),
    vitaminCMg: sum('vitaminCMg'),
    vitaminEMg: sum('vitaminEMg'),
    vitaminDMcg: sum('vitaminDMcg'),
    vitaminB1Mg: sum('vitaminB1Mg'),
    vitaminB2Mg: sum('vitaminB2Mg'),
    vitaminB3Mg: sum('vitaminB3Mg'),
    vitaminB5Mg: sum('vitaminB5Mg'),
    vitaminB6Mg: sum('vitaminB6Mg'),
    biotinMcg: sum('biotinMcg'),
    folateMcgDfe: sum('folateMcgDfe'),
    vitaminB12Mcg: sum('vitaminB12Mcg'),
    ironMg: sum('ironMg'),
    zincMg: sum('zincMg'),
    seleniumMcg: sum('seleniumMcg'),
    resveratrolMg: sum('resveratrolMg'),
    hyaluronicAcidMg: sum('hyaluronicAcidMg'),
    coq10Mg: sum('coq10Mg')
  };
  totals.micronutrients = [
    ['Vitamina C', totals.vitaminCMg, 'mg'],
    ['Vitamina E', totals.vitaminEMg, 'mg'],
    ['Vitamina D', totals.vitaminDMcg, 'μg'],
    ['Vitamina B1', totals.vitaminB1Mg, 'mg'],
    ['Vitamina B2', totals.vitaminB2Mg, 'mg'],
    ['Vitamina B3', totals.vitaminB3Mg, 'mg'],
    ['Vitamina B5', totals.vitaminB5Mg, 'mg'],
    ['Vitamina B6', totals.vitaminB6Mg, 'mg'],
    ['Biotina', totals.biotinMcg, 'μg'],
    ['Folato', totals.folateMcgDfe, 'μg DFE'],
    ['Vitamina B12', totals.vitaminB12Mcg, 'μg'],
    ['Magnesio', totals.magnesiumMg, 'mg'],
    ['Hierro', totals.ironMg, 'mg'],
    ['Zinc', totals.zincMg, 'mg'],
    ['Selenio', totals.seleniumMcg, 'μg'],
    ['Resveratrol', totals.resveratrolMg, 'mg'],
    ['Ácido hialurónico', totals.hyaluronicAcidMg, 'mg'],
    ['Coenzima Q10', totals.coq10Mg, 'mg']
  ].map(([label, value, unit]) => ({ label, value, unit }));
  return totals;
}

function buildNutritionPlan(settings, profile, weight) {
  const basis = settings.chicken_weight_basis === 'cooked' ? 'cooked' : 'raw';
  const chickenName = basis === 'cooked' ? 'Pechuga de pollo (cocida)' : 'Pechuga de pollo (cruda)';
  const chicken = () => desdeGramos(chickenName, settings.chicken_serving_g, 'Pechuga de pollo');
  const tomato = () => desdeUnidades('Tomate', 1);
  const egg = (qty = 1) => desdeUnidades('Huevo', qty);

  const meals = [
    {
      id: 'breakfast',
      name: 'Desayuno',
      options: [
        option('tuna', 'Atún, tomate y huevo', [desdeUnidades('Atún al natural (escurrido)', 1), tomato(), egg(1)]),
        option('egg-ham', 'Huevo revuelto con jamón', [
          egg(settings.breakfast_eggs),
          desdeUnidades('Jamón cocido', settings.ham_slices)
        ])
      ]
    },
    {
      id: 'lunch',
      name: 'Almuerzo',
      options: [
        option('chicken', 'Pollo, tomate y huevo', [chicken(), tomato(), egg(1)]),
        option('beef', 'Bife, tomate y huevo', [tomato(), egg(1)], ['Falta indicar corte y peso del bife'])
      ]
    },
    {
      id: 'snack',
      name: 'Merienda',
      options: [option('shake', 'Batido de proteína + colágeno + vitamina C', [])]
    },
    {
      id: 'dinner',
      name: 'Cena',
      options: [
        option('chicken-veg', 'Pollo, tomate, huevo, remolacha y zanahoria', [chicken(), tomato(), egg(1)], [
          'Faltan los gramos de remolacha',
          'Faltan los gramos de zanahoria'
        ])
      ]
    }
  ];

  const supplements = suplementoTotales();
  const breakfast = meals[0].options[0].totals;
  const lunch = meals[1].options[0].totals;
  const dinner = meals[3].options[0].totals;
  const knownFood = total([
    { ...breakfast },
    { ...lunch },
    { ...dinner }
  ]);

  return {
    profile: {
      birthDate: profile?.birth_date || '1996-12-14',
      heightCm: profile?.height_cm || 180,
      objective: profile?.objective || 'Recomposición corporal (pérdida de grasa) y desinflamación',
      weightKg: weight || 99.6
    },
    settings,
    consistency: {
      expectedDailyChickenG: redondear(settings.chicken_serving_g * 2),
      declaredDailyChickenG: redondear(settings.chicken_daily_g),
      matches: Math.abs(settings.chicken_serving_g * 2 - settings.chicken_daily_g) < 0.1
    },
    meals,
    supplements: {
      schedule: SUPPLEMENTS,
      totals: supplements
    },
    knownDailySubtotal: {
      calories: redondear(knownFood.calories + supplements.calories),
      foodProtein: knownFood.protein,
      proteinPowderG: supplements.proteinPowderG,
      collagenG: supplements.collagenG,
      aminoBlendG: supplements.aminoBlendG,
      fat: redondear(knownFood.fat + SUPPLEMENTS.reduce((n, s) => n + (s.fat || 0), 0)),
      carbs: redondear(knownFood.carbs + SUPPLEMENTS.reduce((n, s) => n + (s.carbs || 0), 0)),
      fiber: knownFood.fiber
    },
    missingForFullTotal: [
      'Gramos de remolacha y zanahoria',
      'Corte y peso del bife si se elige esa opción',
      'Confirmar si el pollo se pesa crudo o cocido',
      'Cantidad de limón y sal para estimar sodio'
    ]
  };
}

module.exports = { buildNutritionPlan, suplementoTotales };
