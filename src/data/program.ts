import type { Phase, Template } from '../types'

export const TOURNAMENT_DATE = '2026-12-24'

const WARM_GENERAL = [
  '3–5 мин лёгкого кардио (эллипс, велосипед или скакалка)',
  'Круги руками, плечи с резинкой — 2×15',
  'Лёгкий разминочный подход первого упражнения: 50% и 70% рабочего веса'
]
const WARM_LEGS = [
  '3–5 мин лёгкого кардио',
  'Приседания без веса 2×10, выпады 2×6 на ногу',
  'Мостик 2×12, качание ногой, голеностоп — круги и подъёмы на носки 2×15',
  'Разминочные подходы первого упражнения: 40%, 60%, 80%'
]
const WARM_JUMP = [
  '5 мин: скакалка или лёгкий бег',
  'Динамика: выпады с вращением, махи ногами 2×10, голеностоп — pogo 2×10',
  '2 пробных прыжка вверх на 70% усилия, потом рабочие на 100%'
]

const homeUpper: Template = {
  id: 'home_upper', title: 'Дом: турник и резинка', place: 'home', optional: true,
  focus: 'Спина, плечи, руки без зала',
  warmup: ['Круги руками, лёгкий вис 2×15 с', 'Резинка: разведение перед собой 2×15'],
  exercises: [
    { id: 'home_pullup' }, { id: 'band_row' }, { id: 'pushup' },
    { id: 'band_face_pull' }, { id: 'band_curl' }, { id: 'band_pushdown' }, { id: 'dead_bug' }
  ]
}
const homeLegs: Template = {
  id: 'home_legs', title: 'Дом: ноги, прыжки, пресс', place: 'home', optional: true,
  focus: 'Ноги и кор дома, коврик и резинка ',
  warmup: ['Лёгкая скакалка/бег на месте 3 мин', 'Мостик 2×12, приседания без веса 2×10'],
  exercises: [
    { id: 'squat_jump' }, { id: 'split_squat_home' }, { id: 'band_bridge' },
    { id: 'calf_bw' }, { id: 'plank' }, { id: 'side_plank' }
  ]
}

export const PHASES: Phase[] = [
  {
    id: 'tournament',
    title: 'Подготовка к турниру и данку',
    from: '2026-01-01',
    to: '2026-12-24',
    goal: 'Прыжок, взрывная сила, стабильность. Верх поддерживаем, не изматываем.',
    note: 'Ноги перед турниром не добиваем: за 3 дня до 24.12 объём ног режется, прыжки идут без отказа.',
    templates: [
      {
        id: 't_a', title: 'Зал A: ноги и мощность', place: 'gym', focus: 'Прыжок, сила ног',
        warmup: WARM_JUMP,
        exercises: [
          { id: 'box_jump' }, { id: 'squat' }, { id: 'rdl', sets: 3, repMin: 6, repMax: 8 },
          { id: 'leg_curl_s' }, { id: 'calf_stand' }, { id: 'plank' }
        ]
      },
      {
        id: 't_b', title: 'Зал B: верх тела', place: 'gym', focus: 'Грудь, спина, плечи — поддержка силы',
        warmup: WARM_GENERAL,
        exercises: [
          { id: 'bb_bench' }, { id: 'lat_pd' }, { id: 'sh_press_m', sets: 3 },
          { id: 'row_m' }, { id: 'face_pull' }, { id: 'pushdown', sets: 2 }, { id: 'db_curl', sets: 2 }
        ]
      },
      {
        id: 't_c', title: 'Зал C: мощность и кор', place: 'gym', focus: 'Взрывные упражнения, один ногой, пресс',
        warmup: WARM_JUMP,
        exercises: [
          { id: 'vertical_jump' }, { id: 'trap_jump' }, { id: 'bulgarian', sets: 3 },
          { id: 'hip_thrust' }, { id: 'calf_sit' }, { id: 'hanging_knee' }, { id: 'pallof' }
        ]
      },
      {
        id: 't_d', title: 'Зал D (по желанию): лёгкий верх + кор', place: 'gym', optional: true,
        focus: 'Если есть силы, объём небольшой',
        warmup: WARM_GENERAL,
        exercises: [
          { id: 'pullup' }, { id: 'db_ohp', sets: 2 }, { id: 'chest_press_m', sets: 2 },
          { id: 'rear_delt_m', sets: 2 }, { id: 'crunch_m' }, { id: 'side_plank' }
        ]
      },
      homeUpper, homeLegs
    ]
  },
  {
    id: 'mass',
    title: 'Набор мышечной массы',
    from: '2026-12-25',
    goal: 'Грудь, спина, плечи, руки — поровну; ноги и пресс сохраняем.',
    note: 'Двойная прогрессия: добиваем верх диапазона повторов во всех подходах, затем прибавляем вес.',
    templates: [
      {
        id: 'm_a', title: 'Зал A: грудь и спина', place: 'gym', focus: 'Жимы и тяги',
        warmup: WARM_GENERAL,
        exercises: [
          { id: 'bb_bench' }, { id: 'lat_pd' }, { id: 'db_incline' },
          { id: 'row_m' }, { id: 'pec_fly' }, { id: 'seated_row_c', sets: 2 }, { id: 'plank', sets: 2 }
        ]
      },
      {
        id: 'm_b', title: 'Зал B: плечи и ноги', place: 'gym', focus: 'Плечи + сохранение ног',
        warmup: WARM_LEGS,
        exercises: [
          { id: 'ohp' }, { id: 'lat_raise' }, { id: 'rear_delt_m' },
          { id: 'leg_press_x' }, { id: 'rdl' }, { id: 'leg_curl_s', sets: 2 }, { id: 'calf_stand', sets: 3 }
        ]
      },
      {
        id: 'm_c', title: 'Зал C: руки и пресс', place: 'gym', focus: 'Бицепс, трицепс, пресс + подтягивания',
        warmup: WARM_GENERAL,
        exercises: [
          { id: 'pullup' }, { id: 'db_curl' }, { id: 'close_bench', sets: 3 },
          { id: 'hammer' }, { id: 'rope_overhead' }, { id: 'cable_crunch' }, { id: 'hanging_knee' }
        ]
      },
      {
        id: 'm_d', title: 'Зал D (по желанию): слабые места', place: 'gym', optional: true,
        focus: 'Верх второй раз + пресс, объём умеренный',
        warmup: WARM_GENERAL,
        exercises: [
          { id: 'sh_press_m', sets: 3 }, { id: 'cable_lat_raise', sets: 3 }, { id: 'chest_press_m', sets: 2 },
          { id: 'high_row', sets: 2 }, { id: 'preacher_curl', sets: 2 }, { id: 'pushdown', sets: 2 }, { id: 'crunch_m' }
        ]
      },
      homeUpper, homeLegs
    ]
  }
]

export const phaseFor = (dateIso: string): Phase => {
  const sorted = [...PHASES].sort((a, b) => b.from.localeCompare(a.from))
  return sorted.find(p => dateIso >= p.from) ?? PHASES[0]
}
export const isoDate = (d = new Date()): string => {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export const daysUntil = (target: string, from = isoDate()): number =>
  Math.round((Date.parse(target + 'T00:00:00') - Date.parse(from + 'T00:00:00')) / 86400000)

export const findTemplate = (id: string): { phase: Phase; template: Template } | null => {
  for (const phase of PHASES) {
    const template = phase.templates.find(t => t.id === id)
    if (template) return { phase, template }
  }
  return null
}
