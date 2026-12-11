import type { Equipment, LoadType, Place } from '../types'

const e = (
  id: string, ru: string, en: string, load: LoadType, settings: string[] = [],
  extra: Partial<Equipment> = {}, place: Place = 'gym'
): Equipment => ({ id, ru, en, load, settings, place, ...extra })

export const EQUIPMENT: Equipment[] = [
  // --- свободные веса ---
  e('barbell', 'Штанга олимпийская (гриф 20 кг)', 'Barbell', 'per_side', [], { base: 20, note: 'кг на сторону (блины)' }),
  e('ez_bar', 'EZ-гриф', 'EZ curl bar', 'per_side', [], { base: 8, note: 'кг на сторону (блины)' }),
  e('trap_bar', 'Трэп-гриф (шестигранный)', 'Trap bar', 'per_side', [], { base: 25, note: 'кг на сторону (блины)' }),
  e('dumbbells', 'Гантели', 'Dumbbells', 'total', [], { note: 'кг в каждой руке' }),
  e('kettlebell', 'Гиря', 'Kettlebell', 'total'),
  e('landmine', 'Ландмайн (угловой упор для штанги)', 'Landmine', 'per_side', [], { base: 20, note: 'кг на сторону' }),
  // --- скамьи и стойки ---
  e('squat_rack', 'Силовая рама / стойки для приседа', 'Power rack', 'per_side', ['высота стоек', 'высота страховки'], { base: 20 }),
  e('bench_flat', 'Скамья горизонтальная со стойками', 'Flat bench', 'per_side', ['позиция стоек'], { base: 20 }),
  e('bench_incline', 'Скамья наклонная со стойками', 'Incline bench', 'per_side', ['угол', 'позиция стоек'], { base: 20 }),
  e('bench_decline', 'Скамья с отрицательным наклоном', 'Decline bench', 'per_side', ['позиция стоек'], { base: 20 }),
  e('bench_adjust', 'Скамья регулируемая (под гантели)', 'Adjustable bench', 'total', ['угол спинки']),
  e('smith', 'Тренажёр Смита', 'Smith machine', 'per_side', ['высота упоров', 'позиция ног'], { base: 15, note: 'кг на сторону (гриф смита часто 15–20 кг, уточни)' }),
  e('preacher', 'Скамья Скотта', 'Preacher bench', 'per_side', ['высота сиденья'], { base: 8 }),
  e('hyper', 'Гиперэкстензия 45°', 'Back extension 45°', 'bodyweight', ['высота упора ног']),
  e('ab_bench', 'Скамья для пресса (наклонная)', 'Sit-up bench', 'bodyweight', ['угол']),
  e('captain_chair', 'Римский стул (ВКР, упор на локти)', "Captain's chair", 'bodyweight'),
  e('dip_station', 'Брусья', 'Dip station', 'bodyweight', ['ширина']),
  e('pullup_bar_gym', 'Турник / перекладина в зале', 'Pull-up bar (gym)', 'bodyweight'),
  // --- блочные ---
  e('lat_pulldown', 'Верхний блок (тяга сверху)', 'Lat pulldown', 'stack', ['высота валиков', 'сиденье']),
  e('seated_row', 'Горизонтальный блок (тяга сидя)', 'Seated cable row', 'stack', ['упор груди', 'сиденье']),
  e('cable_crossover', 'Кроссовер (двойной блок)', 'Cable crossover', 'stack', ['высота блоков']),
  e('cable_single', 'Одиночный блок / функциональная рама', 'Cable station', 'stack', ['высота блока', 'рукоять']),
  e('assisted_pullup', 'Гравитрон (подтягивания с помощью)', 'Assisted pull-up/dip machine', 'stack', ['колено/ступени']),
  // --- рычажные (стек) ---
  e('chest_press', 'Жим от груди (рычажный)', 'Chest press machine', 'stack', ['сиденье', 'ручки', 'упор']),
  e('incline_press_m', 'Жим вверх под углом (рычажный)', 'Incline press machine', 'stack', ['сиденье', 'ручки']),
  e('shoulder_press_m', 'Жим плеч (рычажный)', 'Shoulder press machine', 'stack', ['сиденье', 'ручки']),
  e('pec_deck', 'Бабочка / задняя дельта (Pec Deck)', 'Pec deck / rear delt', 'stack', ['сиденье', 'упор рук', 'угол рук']),
  e('lateral_raise_m', 'Разведение в стороны (тренажёр)', 'Lateral raise machine', 'stack', ['сиденье']),
  e('row_machine', 'Тяга с упором в грудь (рычажная)', 'Chest-supported row machine', 'stack', ['сиденье', 'упор груди']),
  e('high_row_m', 'Верхняя тяга рычажная', 'Pulldown/high row machine', 'stack', ['сиденье', 'валики']),
  e('biceps_curl_m', 'Сгибание на бицепс (тренажёр)', 'Biceps curl machine', 'stack', ['сиденье']),
  e('triceps_ext_m', 'Разгибание на трицепс (тренажёр)', 'Triceps extension machine', 'stack', ['сиденье']),
  e('dip_machine', 'Отжимания на брусьях (рычажный)', 'Seated dip machine', 'stack', ['сиденье']),
  e('leg_extension', 'Разгибание ног', 'Leg extension', 'stack', ['спинка', 'валик']),
  e('leg_curl_seated', 'Сгибание ног сидя', 'Seated leg curl', 'stack', ['спинка', 'валик']),
  e('leg_curl_lying', 'Сгибание ног лёжа', 'Lying leg curl', 'stack', ['валик']),
  e('hip_adductor', 'Сведение ног (приводящие)', 'Hip adductor', 'stack', ['ширина старта']),
  e('hip_abductor', 'Разведение ног (отводящие)', 'Hip abductor', 'stack', ['ширина старта']),
  e('glute_machine', 'Тренажёр для ягодичных (отведение назад)', 'Glute kickback machine', 'stack', ['упор']),
  e('calf_seated', 'Икры сидя', 'Seated calf raise', 'stack', ['валик']),
  e('ab_crunch_m', 'Скручивания (тренажёр для пресса)', 'Ab crunch machine', 'stack', ['сиденье', 'упор']),
  e('rotary_torso', 'Вращение корпуса (тренажёр)', 'Rotary torso', 'stack', ['сиденье']),
  e('back_ext_m', 'Разгибание спины (тренажёр)', 'Seated back extension', 'stack', ['упор']),
  // --- пластинчатые ---
  e('leg_press', 'Жим ногами (платформа 45° или горизонтальный)', 'Leg press', 'per_side', ['спинка', 'позиция стоп'], { base: 0, note: 'кг на сторону (блины); каретка весит ~ 40–60 кг — запиши свою цифру отдельно' }),
  e('hack_squat', 'Гакк-присед', 'Hack squat', 'per_side', ['позиция стоп', 'упоры'], { base: 0 }),
  e('calf_standing', 'Икры стоя (рычажный / Смит)', 'Standing calf raise', 'per_side', ['плечевые упоры'], { base: 0 }),
  e('tbar_row', 'Т-тяга (Т-гриф / ландмайн)', 'T-bar row', 'per_side', ['упор груди'], { base: 20 }),
  e('plate_chest_press', 'Жим от груди (пластинчатый)', 'Plate-loaded chest press', 'per_side', ['сиденье'], { base: 0 }),
  e('plate_row', 'Тяга пластинчатая (с упором)', 'Plate-loaded row', 'per_side', ['сиденье', 'упор'], { base: 0 }),
  e('plate_shoulder', 'Жим плеч пластинчатый', 'Plate-loaded shoulder press', 'per_side', ['сиденье'], { base: 0 }),
  e('hip_thrust_m', 'Ягодичный мост (тренажёр / штанга+скамья)', 'Hip thrust', 'per_side', ['скамья'], { base: 20 }),
  e('sled', 'Сани (пластинчатые, толкать)', 'Sled', 'per_side', [], { base: 0 }),
  // --- функциональное / плиометрика ---
  e('plyo_box', 'Плиометрический бокс', 'Plyo box', 'bodyweight', ['высота']),
  e('med_ball', 'Медбол', 'Medicine ball', 'total'),
  e('jump_rope', 'Скакалка', 'Jump rope', 'time'),
  e('foam_roller', 'Массажный ролик', 'Foam roller', 'time'),
  e('ab_wheel', 'Ролик для пресса', 'Ab wheel', 'bodyweight'),
  // --- дом ---
  e('pullup_bar_home', 'Турник (дом)', 'Pull-up bar (home)', 'bodyweight', [], {}, 'home'),
  e('band', 'Резинка (петля / трубка)', 'Resistance band', 'band', ['хват/якорь', 'уровень (цвет)'], { note: 'уровень 1–5 по цвету; запиши свои цвета в заметках' }, 'home'),
  e('mat', 'Коврик', 'Mat', 'bodyweight', [], {}, 'home'),
  e('floor', 'Пол / стена (без оборудования)', 'Floor/wall', 'bodyweight', [], {}, 'home')
]

export const EQUIPMENT_BY_ID: Record<string, Equipment> = Object.fromEntries(EQUIPMENT.map(x => [x.id, x]))
