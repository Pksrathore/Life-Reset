/* Reclock schedule data: the gym routine and the meal plan, plus helpers that
   turn them into a timed list for any date and into calendar reminders (.ics).
   Works in the browser (window.Plan) and in Node (module.exports). */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------
  //  GYM ROUTINE  (numbers are the Weeks 3–4 version)
  // ---------------------------------------------------------------------------
  const WARMUP = [
    '4 min easy bike or incline walk, building to a light sweat',
    '10 leg swings each side (hold the rail, swing front-to-back)',
    '10 arm circles forward, 10 backward',
    '10 bodyweight squats, slow, chest up',
    '10 hip hinges, hands on hips, push hips back with a flat back',
  ];
  const COOLDOWN = [
    '3 min slow walk until breathing settles',
    'Calf stretch against a wall, 30 sec each leg',
    'Kneeling hip-flexor stretch, 30 sec each side',
    'Standing hamstring stretch, 30 sec each leg',
    'Doorway chest stretch, 30 sec',
  ];

  // index = JS weekday (0 Sun … 6 Sat)
  const GYM = [
    { key: 'sun', name: 'Rest', dur: '—', effort: 'Very easy', gym: false,
      intro: 'Recovery is when fitness actually builds. Keep moving lightly, nothing hard.',
      sections: [{ title: 'Today', items: [
        'Relaxed walk, 30–40 min',
        'Meal prep for the week (protein portions for Mon, Wed, Fri)',
        'Pack the gym bag for Monday',
        'Look back at the week: how many boxes ticked?',
      ] }] },
    { key: 'mon', name: 'Intervals + Push', dur: '50 min', effort: 'Hard', gym: true,
      intro: 'The hardest cardio day of the week, then upper-body push work done as a circuit so your heart rate stays up.',
      sections: [
        { title: 'Intervals, 20 min on the bike or rower', items: [
          '1 min hard (155–175 bpm, only a few words possible), then 2 min easy — repeat 6 times',
          'Finish with 2 min very easy',
        ], note: 'Bike: raise resistance for the hard minute, don’t just spin faster. Rower: 28–32 strokes/min hard, 20 easy.' },
        { title: 'Push circuit, 3 rounds', note: 'Go straight from one move to the next, rest 60 sec after each round.', rounds: 3, table: [
          ['Dumbbell bench press', '10', 'Feet flat, shoulder blades squeezed into the bench, lower to chest level in 2 sec'],
          ['Seated dumbbell shoulder press', '10', 'Back against the pad, press straight up, don’t arch the lower back'],
          ['Push-ups', 'Max clean reps', 'Body in one straight line; drop to knees once form breaks'],
          ['Cable triceps pushdown', '12', 'Elbows pinned to your sides, only the forearms move'],
          ['Mountain climbers', '30 sec', 'Hands under shoulders, drive knees to chest at a steady pace'],
        ] },
      ],
      after: ['Protein meal within 2 hours (paneer, eggs or chicken)'] },
    { key: 'tue', name: 'Fast-day easy cardio', dur: '35 min', effort: 'Easy', gym: true, noWarm: true,
      intro: 'You’re fasting, so today only keeps the streak alive and loosens you up. No intervals, no heavy lifting.',
      sections: [
        { title: 'Before you go', items: ['Drink a glass of water before leaving'] },
        { title: 'Incline walk, 25 min on the treadmill', items: [
          'Speed 5–6 km/h, incline 6–10%',
          'Stay in Zone 2 (120–140 bpm): you can talk in full sentences',
          'Don’t hold the handrails; swing your arms naturally',
        ] },
        { title: 'Mobility, 10 min', items: [
          'Cat-cow × 10 slow reps',
          'Kneeling hip-flexor stretch, 45 sec each side',
          'Thoracic rotations on all fours × 8 each side',
          'Deep squat hold, 3 × 30 sec (hold a rack for balance)',
        ] },
      ],
      warn: 'Feel weak or light-headed? Stop at a 20-min slow walk. It still counts as done.' },
    { key: 'wed', name: 'Pull + Row', dur: '50 min', effort: 'Moderate–hard', gym: true,
      intro: 'Back and biceps circuit, then rowing, which works the same muscles and your lungs together.',
      sections: [
        { title: 'Pull circuit, 3 rounds', note: 'Rest 60 sec after each round.', rounds: 3, table: [
          ['Lat pulldown', '10', 'Pull the bar to upper chest, lead with elbows, don’t lean far back'],
          ['Seated cable row', '10', 'Sit tall, pull handle to belly button, squeeze shoulder blades together'],
          ['One-arm dumbbell row', '10 each arm', 'Hand and knee on bench, pull dumbbell to your hip'],
          ['Face pulls (rope)', '15', 'Cable at face height, pull rope toward your forehead, elbows high'],
          ['Dumbbell curls', '12', 'Elbows still, lower slowly in 2 sec'],
        ] },
        { title: 'Rowing pieces, 15 min', items: [
          '500 m steady at 140–155 bpm (short sentences only), then 2 min easy — repeat 3 times',
        ], note: 'Stroke order: legs push → lean back slightly → arms pull; reverse on the way back. Damper 3–5; higher isn’t better.', rowTimes: true },
      ],
      after: ['Protein meal within 2 hours'] },
    { key: 'thu', name: 'Long Zone 2', dur: '50 min', effort: 'Easy–steady', gym: true, noWarm: true, coolText: 'Cool-down stretches (calves, hips, hamstrings)',
      intro: 'The fat-burning, engine-building day. It should feel easy the whole way, almost too easy.',
      sections: [
        { title: 'Short warm-up', items: ['5 min easy on your chosen machine'] },
        { title: 'Steady cardio, 35 min at 120–140 bpm', items: [
          'Pick one machine, or split it: 20 min bike + 15 min elliptical',
        ], note: 'If your heart rate climbs above 140, slow down; don’t stop. Your podcast or series goes here, and only here.' },
        { title: 'Core, 3 rounds', note: '30 sec rest between rounds.', rounds: 3, table: [
          ['Plank', '40 sec', 'Elbows under shoulders, squeeze glutes, don’t let hips sag'],
          ['Dead bug', '10 each side', 'Lower back pressed to the floor, opposite arm and leg extend slowly'],
          ['Side plank', '20 sec each side', 'Hips lifted, body in a straight line; knees down if needed'],
        ] },
      ] },
    { key: 'fri', name: 'Legs + Finisher', dur: '50 min', effort: 'Hard', gym: true, warmExtra: 'Add 10 extra bodyweight squats',
      coolText: 'Extra time on hamstrings and hip flexors',
      intro: 'Legs are your biggest muscles, so this circuit burns the most. The short sprint finisher ends the week’s hard work.',
      sections: [
        { title: 'Leg circuit, 3 rounds', note: 'Rest 60–90 sec after each round.', rounds: 3, table: [
          ['Goblet squat', '12', 'Dumbbell at chest, sit between your heels, knees track over toes'],
          ['Romanian deadlift (dumbbells)', '10', 'Soft knees, push hips back, weights slide down your thighs, flat back'],
          ['Walking lunges', '10 each leg', 'Long step, back knee nearly touches the floor, torso upright'],
          ['Leg press', '12', 'Feet shoulder-width, lower until knees reach about 90°, don’t lock out'],
          ['Step-ups onto a bench', '10 each leg', 'Push through the heel of the top foot, don’t bounce off the bottom one'],
        ] },
        { title: 'Finisher, 10 min — pick one', items: [
          'Bike sprints: 20 sec all-out / 40 sec easy × 8 — or sled push: 6 lengths, walk back to rest',
        ] },
      ],
      after: ['Protein meal within 2 hours'] },
    { key: 'sat', name: 'Fun cardio', dur: '45–60 min', effort: 'Steady', gym: true, noWarm: true, noCool: true,
      intro: 'Any activity you enjoy, as long as you move for 45 minutes or more at a steady effort. Change it whenever it gets boring.',
      sections: [
        { title: 'Choose today’s activity', items: [
          'Pick one: swimming, badminton, football, cycling, a hike, a long brisk walk somewhere new — or the gym mix: 15 min bike → 15 min rower → 15 min incline walk (140–150 bpm)',
          'Make a new playlist for it',
          'Do it for 45+ minutes',
        ], activity: true },
      ] },
  ];

  const GYM_HABITS = [
    'Gym bag packed the night before',
    'Train at the same time slot every day',
    'Bad day? 20 minutes of Zone 2 still counts as done',
    'Never miss two days in a row',
    'Drink about 3 litres of water across the day',
  ];
  const GYM_WEIGHTS = 'Pick a weight where the last 2 reps of each set feel hard but your form stays clean. When all 3 rounds feel easy for a full week, go up one dumbbell size (or 2.5–5 kg on machines). If form breaks before the target reps, drop down.';
  const GYM_SAFETY = 'Stop and get checked if you feel chest pain, dizziness, palpitations or unusual breathlessness. Knee or shin pain means swapping the treadmill for the bike or elliptical for a week.';
  const CHECKPOINTS = [
    { id: 'rhr', name: 'Resting heart rate', how: 'On waking, before getting up', unit: 'bpm' },
    { id: 'bike', name: '12-min bike test', how: 'Max distance at a hard, steady pace', unit: 'km' },
    { id: 'row', name: '1 km row', how: 'Time', unit: 'min:sec' },
    { id: 'wt', name: 'Body weight', how: 'Same scale, same morning time', unit: 'kg', w1: '92' },
    { id: 'waist', name: 'Waist', how: 'At the belly button', unit: 'cm' },
  ];

  // ---------------------------------------------------------------------------
  //  MEAL PLAN
  // ---------------------------------------------------------------------------
  const TARGETS = [
    ['Calories', '~2,000 kcal', '~600 kcal'],
    ['Protein', '140–150 g', '~20 g'],
    ['Cooking oil or ghee', '3 tsp (15 ml) max', '1 tsp'],
    ['Water', '3.5 L', '3 L'],
    ['Food ordered from outside / quick-commerce snacks', '0', '0'],
  ];
  const TARGET_NOTES = [
    'Rate: 0.5–1 kg a week, judged on the 7-day average.',
    'First milestone: 85 kg. Second: 77 kg (a BMI of 25).',
    'Maintenance estimate: ~2,750 kcal a day. Lower the daily target by ~70 kcal after every 5 kg lost.',
    'Busy day priority: (1) protein in each meal, (2) the steamed lunch bowl, (3) logging, (4) snacks. Prep tasks protect the next day — do them even if the day went badly.',
  ];

  // index = JS weekday
  const MENU = [
    { b: 'Poha + 2 boiled eggs', l: '150 g low-fat paneer, mint curd, 100 g potato', s: 'Chocolate shrikhand', d: 'Soup night (100 g chicken or tofu)' },
    { b: 'Egg bhurji toast', l: '150 g low-fat paneer, lemon-pepper, 1 roti', s: '2 boiled eggs', d: 'Home chicken curry (150 g), 1 roti' },
    { b: 'Fast: no breakfast', l: '400 g veg, no salt', s: '—', d: 'Sabudana in milk, no sugar' },
    { b: 'Paneer bhurji wrap', l: '2 eggs + 4 whites, peanut-chilli, 100 g sweet potato', s: '30 g roasted chana', d: 'Dal-paneer, 1 roti' },
    { b: 'Overnight oats', l: '150 g chicken, tandoori curd, 75 g rice', s: '60 g paneer tikka bites', d: 'Light egg curry, 1 roti' },
    { b: 'Soya veg dalia', l: '200 g tofu, sesame-soy, 50 g boiled chana', s: '30 g crunchy soya', d: 'Home chilli paneer (150 g)' },
    { b: 'Paneer besan chilla', l: '150 g chicken, salsa-lime, 1 roti', s: 'Fruit + chaas', d: 'Soya pulao + raita, or party night' },
  ];
  const SNACK2 = 'One fruit, a glass of chaas, or 30 g from a jar';

  // Night-before prep (D10, 21:30), index = the night it is done on
  const NIGHT_PREP = [
    { for: 'Mon', min: 5, items: ['Covered by Sunday prep', 'Marinate 150 g chicken for Monday dinner'] },
    { for: 'Tue (fast)', min: 5, items: ['Measure 60 g sabudana into a bowl', 'Fill 3 water bottles'] },
    { for: 'Wed', min: 15, items: ['Boil 6 eggs', 'Put 160 g paneer and the peanut-chilli jar at the front of the fridge'] },
    { for: 'Thu', min: 5, items: ['Make overnight oats in a jar', 'Box one cooked chicken portion for Thursday lunch'] },
    { for: 'Fri', min: 10, items: ['Press 200 g tofu (wrap in a cloth, weigh down 20 min) and box it', 'Soak 25 g chana'] },
    { for: 'Sat', min: 10, items: ['Grate 60 g paneer', 'Chop onion, tomato and chilli for the chilla'] },
    { for: 'Sun', min: 5, items: ['Boil 2 eggs', 'Move frozen chicken for soup night to the fridge to thaw'] },
  ];
  const CHICKEN_PLAN = [
    ['Sunday prep', '150 g', 'Marinated raw', 'Monday dinner'],
    ['Wednesday refresh', '300 g', 'Marinated and cooked', 'Thursday lunch, Saturday lunch'],
    ['Sunday evening', '100 g', 'Cooked fresh', 'Sunday soup night'],
  ];

  const MEAL_CHECK = ['Protein portion weighed (paneer, chicken, tofu, oats, dal)', 'Oil or ghee measured with a spoon: 1 tsp max', 'Plate or bowl matches the day’s menu'];
  const LUNCH_CHECK = ['Steam veg: hard veg 8–10 min, medium 5–6, soft 2–4', 'Salt and dress the veg while warm', 'Add the protein and the carb'];
  const LOG_CHECK = ['Protein total (aim for 140 g or more)', 'Water total (aim for 3.5 L)', 'Ordered anything from outside? Y/N, and what', 'One-line note: hunger, cravings, energy, gym'];

  // Weekly tasks. dow = JS weekday
  const WEEKLY = [
    { id: 'W1', dow: 6, time: '21:00', min: 20, title: 'Main grocery order', done: 'Order placed for Sunday morning delivery',
      items: ['Check the fridge and jars first; buy only what’s short', 'Use the weekly grocery list (Meals → Reference)', 'Nothing from the never-order list'] },
    { id: 'W2', dow: 0, time: '10:00', min: 90, title: 'Sunday prep', done: 'Every item ticked',
      items: ['Hang 1 kg curd in muslin (~500 g hung curd by evening)', 'Wash and chop 2 kg veg: 300 g lunch boxes for Mon, Wed, Thu + one 400 g box for Tuesday + loose veg for dinners',
        'Marinate 150 g chicken for Monday dinner', 'Roast 100 g makhana and refill jar 1', 'Refill jar 2 with roasted chana',
        'Make crunchy soya (60 g dry: boil, squeeze, spice, pan-roast till crisp) for jar 3', 'Boil 4 eggs',
        'Mix 3 dressings: lemon-pepper, peanut-chilli, sesame-soy', 'Grind green chutney', 'Make chocolate shrikhand for today’s snack'] },
    { id: 'W3', dow: 0, time: '18:00', min: 15, title: 'Weekly review', done: 'Questions answered in the sheet',
      items: ['This week’s 7-day average weight next to last week’s', 'Count days with 140 g+ protein (target: 5 of 6)', 'Count days anything was ordered from outside (target: 0)',
        'Note the meal you liked least and the craving that came up most', 'Swap next week’s least-liked meal for another option in the same slot'] },
    { id: 'W4', dow: 2, time: '20:00', min: 10, title: 'Top-up grocery order', done: 'Order placed for Wednesday delivery',
      items: ['400 g low-fat paneer', '300 g chicken breast', '1.5 L double toned milk', '1 kg curd', '1.5 kg veg', 'Lemons, herbs, fruit for Wed–Sat'] },
    { id: 'W5', dow: 3, time: '19:00', min: 45, title: 'Wednesday refresh', done: 'Every item ticked',
      items: ['Chop 1.5 kg veg into lunch boxes for Fri, Sat and Sun', 'Hang 500 g curd', 'Marinate 300 g chicken, cook it (steam 10–12 min or pan), cool, box as two 150 g portions for Thu and Sat',
        'Top up all three jars', 'Check dressings; remake any that are finished'] },
  ];

  const PERIODIC = [
    { id: 'F1', title: 'Calorie adjustment check', when: 'Every 2nd Sunday, 18:15 (after the weekly review)', time: '18:15', min: 10, first: '2027-01-17',
      items: ['Use the 7-day average from the last two weeks', 'Dropped 0.5–1 kg a week → change nothing', 'Dropped < 0.3 kg a week two weeks in a row → cut 150 kcal (drop Snack 2, or the lunch roti)',
        'Dropped > 1.2 kg a week, or gym lifts fell for 2 weeks → add 150 kcal (a roti, a fruit, or 50 g paneer)', 'Note the decision in the sheet'] },
    { id: 'M1', title: 'Waist measurement', when: '1st of each month, 07:20', time: '07:20', min: 2, first: '2027-01-01', items: ['Waist at the navel, logged'] },
    { id: 'M2', title: 'Portion recheck week starts', when: 'First full week of each month', time: '08:00', min: 2, first: '2027-01-04',
      items: ['Weigh every portion, every meal, for 7 days to catch drift'] },
    { id: 'M3', title: 'Restock pantry (with the main order)', when: '1st Saturday of each month, with W1', time: '21:00', min: 10, first: '2027-01-02',
      items: ['Oats, dalia, besan, atta, rice, dal, sabudana', 'Spices, oils, ghee topped up'] },
    { id: 'M4', title: 'Milestone recalculation', when: 'Each time the 7-day average crosses 87, 82 or 77 kg — that Sunday', manual: true,
      items: ['Lower the daily target by ~70 kcal', 'Update menu portions'] },
  ];

  const SETUP = [
    { id: 'S1', date: '2026-12-20', time: '21:00', min: 20, title: 'Place a starter grocery order', done: 'Order placed for Monday morning delivery',
      items: ['400 g low-fat or high-protein paneer', '2 L double toned milk', '1 kg plain toned curd', '12 eggs', '150 g chicken breast for Monday dinner',
        '1.5 kg mixed veg: broccoli, carrot, beans, capsicum, cauliflower', '6 lemons, coriander, mint', '100 g makhana and 250 g roasted chana', '250 g sabudana if not already at home'] },
    { id: 'S2', date: '2026-12-21', time: '07:15', min: 5, title: 'Baseline weigh-in and waist', done: 'Weight and waist logged', items: [] },
    { id: 'S3', date: '2026-12-21', time: '07:30', min: 20, title: 'Set up the tracking sheet', done: 'Tab with all columns and the 7-day formula',
      items: ['Date', 'Weight (kg)', '7-day average: =AVERAGE of the last 7 weight cells', 'Protein (g)', 'Water (L)', 'Ordered outside (Y/N)', 'Gym (Y/N)', 'Notes: cravings, hunger, energy', 'A separate row each month for waist (cm)'] },
    { id: 'S4', date: '2026-12-21', time: '19:00', min: 15, title: 'Clean up quick-commerce apps', done: 'No snack or sweet items saved or in cart on any app',
      items: ['Blinkit, Zepto, Instamart, Flipkart Minutes: empty carts, remove saved snacks, sweets, ice cream, soft drinks', 'Turn off promotional notifications', 'Save the allowed list as favourites: fruit, plain curd, paneer, eggs, veg, makhana, chana'] },
    { id: 'S5', date: '2026-12-21', time: '19:15', min: 5, title: 'Switch the default milk', done: 'Double toned milk is the saved or subscribed milk', items: [] },
    { id: 'S6', date: '2026-12-21', time: '19:20', min: 10, title: 'Buy the kitchen kit (arrive by Wed 23 Dec)', done: 'All items delivered',
      items: ['3 airtight 1 L jars for snacks', '8 lunch boxes, ~750 ml', '3 small glass jars for dressings', 'Muslin cloth for hanging curd', 'Measuring spoons (tsp and tbsp)'] },
    { id: 'S7', date: '2026-12-21', time: '21:00', min: 45, title: 'Mini prep for the first week', done: 'Veg boxes for Wed–Fri, hung curd, two jars full',
      items: ['Chop veg into 3 boxes of 300 g for Wed, Thu and Fri lunch', 'Hang 500 g curd overnight in the fridge', 'Roast 100 g makhana and fill a jar', 'Fill the roasted chana jar', 'Mix the lemon-pepper dressing in a jar'] },
  ];

  const TRIGGERS = [
    { id: 'X1', trigger: 'Urge to order a snack or sweet', title: 'Craving protocol', due: 'Immediately',
      items: ['Drink a glass of water or nimbu soda', 'Eat the matching swap from the craving table', 'Wait 10 minutes', 'Still want to order? Only from the allowed list: fruit, plain curd, paneer, eggs, veg, makhana, chana', 'Log the result in tonight’s daily log'] },
    { id: 'X2', trigger: 'A party, dinner out or event is planned', title: 'Party day plan', due: 'Morning of the event',
      items: ['Normal breakfast and lunch bowl; skip both snacks', 'Eat 2 boiled eggs or 60 g paneer tikka before leaving', 'First plate: grilled or tandoori starters and salad',
        'Then one roti or a small scoop of rice with dal or a dry sabzi', 'One small dessert or fruit, or none', 'Drinks: nimbu soda or chaas first; if alcohol, max 2, spirit with soda or diet mixer', 'Next morning: normal breakfast'] },
    { id: 'X3', trigger: 'A snack jar is empty or nearly empty', title: 'Refill that jar', due: 'Same day, by 21:30', items: ['Jar full'] },
    { id: 'X4', trigger: 'A protein (paneer, eggs, chicken, tofu) will run out before the next order', title: 'Restock protein', due: 'Same day',
      items: ['Add it to the next order, or place a small order now', 'Protein in stock for the next 2 days'] },
    { id: 'X5', trigger: 'Dizzy or shaky on two Tuesdays', title: 'Fast-day adjustment', due: 'Next Monday',
      items: ['Decide whether your fast allows 150 g paneer or curd at lunch', 'Update the Tuesday lunch task'] },
    { id: 'X6', trigger: 'Anything ordered from outside', title: 'Reset, don’t compensate', due: 'Next meal',
      items: ['Next meal eaten as planned', 'No skipped meals, no extra cardio'] },
    { id: 'X7', trigger: 'Bored of a meal', title: 'Swap it', due: 'Next weekly review', items: ['New option chosen from Reference for that slot'] },
    { id: 'X8', trigger: 'Travel or a day away from home', title: 'Travel plan', due: 'Day before',
      items: ['Pack protein snacks: boiled eggs, roasted chana, crunchy soya', 'Restaurant picks from the party-day table'] },
  ];

  const REF = {
    breakfast: [
      ['Egg bhurji toast (3 eggs + 2 whites, 2 slices bread)', '~445', '32 g', 'No'],
      ['Paneer bhurji wrap (80 g paneer, 1 roti, 100 g curd)', '~360', '25 g', 'No'],
      ['Paneer besan chilla (50 g besan, 60 g paneer, 100 g curd)', '~420', '28 g', 'Grate paneer'],
      ['Moong dal chilla (50 g dal, 50 g paneer, 100 g curd)', '~380', '27 g', 'Soak dal overnight'],
      ['Soya veg dalia (50 g dalia, 30 g soya, 100 g curd)', '~385', '25 g', 'No'],
      ['Masala omelette + toast + tea', '~370', '27 g', 'No'],
      ['Overnight oats (40 g oats, milk, hung curd, chia)', '~410', '22 g', 'Make the jar'],
      ['Poha + 2 boiled eggs', '~420', '19 g', 'Boil eggs'],
    ],
    lunch: [
      ['Low-fat paneer', '150 g', '~285', '33 g'], ['Chicken breast', '150 g raw', '~205', '36 g'], ['Eggs', '2 whole + 4 whites', '~212', '27 g'],
      ['Tofu', '200 g', '~240', '26 g'], ['Paneer + soya', '100 g + 20 g dry', '~260', '32 g'],
    ],
    dressings: 'Lemon-pepper, mint hung curd, tandoori curd, green chutney yogurt, peanut-chilli, sesame-soy, mustard-honey, salsa-lime, chatpata chaat, garlic-chilli tadka, south tadka, coriander pesto.',
    dinner: [
      ['Home chicken curry + roti', '~400', '39 g'], ['Dal-paneer + roti', '~440', '32 g'], ['Light egg curry + roti', '~435', '30 g'], ['Paneer tikka tray + roti', '~460', '31 g'],
      ['Home chilli paneer', '~410', '33 g'], ['Soya pulao + raita', '~450', '25 g'], ['Soup night', '~330', '35 g'],
    ],
    cravings: [
      ['Salty crunch (banana chips, Kurkure, namkeen)', '30 g masala makhana, crunchy soya or roasted chana', '110–125'],
      ['Instant noodles', 'Egg-drop veg soup, or masala oats', '160–170'],
      ['Mithai, cake, chocolate', '2 dates + 5 almonds, or 2 squares 70% dark chocolate', '55–95'],
      ['Ice cream, kulfi', 'Chocolate shrikhand, or frozen banana whipped with curd', '125–135'],
      ['Fizzy drink', 'Nimbu soda with black salt', '~10'],
      ['Lassi, badam milk', 'Homemade chaas', '~40'],
      ['Rusk, biscuits with tea', '2 boiled eggs or 30 g roasted chana', '110–145'],
    ],
    restaurants: [
      ['North Indian', 'Tikka, tandoori, dal, raita, 1 tandoori roti, salad', 'Butter or malai gravies, naan, pakoda, biryani'],
      ['Chinese', 'Clear soup, chilli paneer or chicken dry, stir-fried veg', 'Fried rice, noodles, manchurian, spring rolls'],
      ['South Indian', 'Idli, plain dosa, sambar', 'Vada, extra butter'],
      ['Cafe / Italian', 'Grilled chicken or paneer salad, minestrone', 'Creamy pasta, garlic bread, fries'],
      ['Street / fast food', 'Grilled wrap, tikka roll without mayo, chana chaat', 'Fries, burgers, pav bhaji'],
    ],
    grocery: [
      ['Low-fat or high-protein paneer', '850 g–1 kg'], ['Chicken breast', '550 g'], ['Eggs', '30'], ['Tofu', '200 g'], ['Soya chunks', '100 g'],
      ['Double toned milk', '3.5 L'], ['Plain toned curd', '3–4 kg'],
      ['Veg (broccoli, carrot, beans, cauliflower, cabbage, capsicum, beetroot, mushroom, spinach, cucumber, onion, tomato)', '4–5 kg'],
      ['Lemons, coriander, mint, ginger, garlic, green chilli, curry leaves', 'As needed (12 lemons)'], ['Fruit', '7–10 pieces'], ['Makhana / roasted chana', '100 g / 250 g'],
    ],
    monthly: 'Oats, dalia, besan, atta, rice, moong dal, chana, rajma, sabudana, chia, almonds, dates, unsweetened peanut butter, 70% dark chocolate, cocoa, oils, ghee, soy sauce, vinegar, salsa, spices.',
    never: 'Banana or tapioca chips, Kurkure, namkeen, instant noodles or pasta, packaged mithai, ice cream, soft drinks, packaged juice, rusk, “digestive” biscuits, cigarettes.',
  };

  // ---------------------------------------------------------------------------
  //  DATE HELPERS
  // ---------------------------------------------------------------------------
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const pad = n => String(n).padStart(2, '0');
  const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
  const diffDays = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
  const mondayOf = k => addDays(k, -((parseKey(k).getDay() + 6) % 7));
  const addMin = (t, m) => { const [h, mm] = t.split(':').map(Number); const x = h * 60 + mm + m; return `${pad(Math.floor(x / 60) % 24)}:${pad(x % 60)}`; };

  function programWeek(k, start) { return Math.floor(diffDays(mondayOf(start), k) / 7) + 1; }

  // ---------------------------------------------------------------------------
  //  WHAT HAPPENS ON A DATE
  //  item: { id, time, min, title, detail, cat, items[], ref }
  //  cat: meal | water | gym | prep | log | weekly | monthly | setup
  // ---------------------------------------------------------------------------
  function itemsForDate(k, cfg) {
    cfg = cfg || {};
    const start = cfg.start || '2026-12-21';
    const gymTime = cfg.gymTime || '19:00';
    const dow = parseKey(k).getDay();
    const out = [];
    const add = (o) => out.push(o);
    const menu = MENU[dow];
    const prep = NIGHT_PREP[dow];

    if (k >= start) {
      if (dow === 2) {
        add({ id: 'T1', time: '07:15', min: 2, cat: 'log', title: 'Morning weigh-in', detail: 'Before water or food. Expect a dip on Wednesday, not a real loss.' });
        add({ id: 'T2', time: '09:00', min: 3, cat: 'meal', title: 'Soak sabudana', detail: '60 g, rinsed until the water runs clear, soaking in just enough water to cover.' });
        add({ id: 'T3a', time: '11:00', min: 1, cat: 'water', title: 'Water: first 1 L', detail: 'Fast day: 3 L of water, plain green tea, black coffee, unsalted lemon water.' });
        add({ id: 'T4', time: '13:30', min: 15, cat: 'meal', title: 'No-salt steamed lunch', detail: '400 g steamed veg with a ghee-jeera tadka, lemon, pepper, ginger, coriander.',
          items: ['1 tsp ghee, heat, add jeera until it crackles', 'Toss the hot steamed veg in it', 'Grated ginger, green chilli, black pepper, roasted jeera powder', 'Lemon and fresh coriander or mint last'] });
        add({ id: 'T3b', time: '15:00', min: 1, cat: 'water', title: 'Water: 2 L total', detail: 'No salt, nothing sweet today.' });
        add({ id: 'T5', time: '17:00', min: 5, cat: 'meal', title: 'Optional unsalted makhana', detail: '20 g roasted in ghee with black pepper — only if hungry.' });
        add({ id: 'T6', time: '19:30', min: 15, cat: 'meal', title: 'Sabudana in milk', detail: '60 g sabudana in 300 ml double toned milk until clear; cardamom, cinnamon, saffron; no sugar.' });
        add({ id: 'T3c', time: '20:00', min: 1, cat: 'water', title: 'Water: 3 L total', detail: '' });
        add({ id: 'T9', time: '21:30', min: prep.min, cat: 'prep', title: 'Night-before prep for Wed', detail: prep.items.join('; '), items: prep.items });
        add({ id: 'T8', time: '22:00', min: 3, cat: 'log', title: 'Daily log', detail: 'Water, how you felt, any dizziness. Dizzy or shaky? Sit down and drink water. Twice on Tuesdays → start trigger X5.' });
      } else {
        add({ id: 'D1', time: '07:15', min: 2, cat: 'log', title: 'Morning weigh-in', detail: 'Weight logged before water or food.' });
        add({ id: 'D3', time: '08:30', min: 15, cat: 'meal', title: 'Breakfast: ' + menu.b, detail: '~430 kcal, 25–30 g protein.', items: MEAL_CHECK });
        add({ id: 'D2', time: '11:00', min: 1, cat: 'water', title: 'Water: first 1 L', detail: 'Bottle 1 finished.' });
        add({ id: 'D4', time: '13:30', min: 10, cat: 'meal', title: 'Lunch bowl: ' + menu.l, detail: '~550 kcal, 35–45 g protein. 300 g veg + protein + small carb + dressing.', items: LUNCH_CHECK.concat(MEAL_CHECK.slice(0, 2)) });
        add({ id: 'D5', time: '15:00', min: 1, cat: 'water', title: 'Water: 2 L total', detail: 'Bottle 2 finished.' });
        add({ id: 'D6', time: '16:30', min: 2, cat: 'meal', title: 'Snack 1: ' + menu.s, detail: '~180 kcal, 10–15 g protein. Craving? Use the matching swap.' });
        add({ id: 'D7', time: '18:30', min: 2, cat: 'meal', title: 'Snack 2 / pre-gym', detail: SNACK2 + ' (~120 kcal).' });
        add({ id: 'D8', time: '20:00', min: 1, cat: 'water', title: 'Water: 3.5 L total', detail: 'Bottle 3 finished.' });
        add({ id: 'D9', time: '20:30', min: 25, cat: 'meal', title: 'Dinner: ' + menu.d, detail: '~450 kcal, 30–40 g protein.', items: MEAL_CHECK });
        add({ id: 'D10', time: '21:30', min: prep.min, cat: 'prep', title: 'Night-before prep for ' + prep.for, detail: prep.items.join('; '), items: prep.items });
        add({ id: 'D11', time: '22:00', min: 3, cat: 'meal', title: 'Night milk', detail: '250 ml warm double toned milk, spices, no sugar (~115 kcal, 8 g protein).' });
        add({ id: 'D12', time: '22:15', min: 3, cat: 'log', title: 'Daily log', detail: 'Protein, water, ordered-outside and a one-line note.', items: LOG_CHECK });
      }
      WEEKLY.filter(w => w.dow === dow && k >= start).forEach(w => add({ id: w.id, time: w.time, min: w.min, cat: 'weekly', title: w.title, detail: 'Done when: ' + w.done, items: w.items }));
    }

    // gym (starts with the program too)
    if (k >= start) {
      const g = GYM[dow];
      if (g.gym) add({ id: 'GYM', time: gymTime, min: parseInt(g.dur, 10) || 50, cat: 'gym', title: 'Gym: ' + g.name, detail: `${g.dur} · ${g.effort}. Full checklist on the Gym tab.`, gym: dow });
      else add({ id: 'GYM', time: '17:00', min: 40, cat: 'gym', title: 'Rest day: relaxed walk', detail: '30–40 min, easy. Pack the gym bag for Monday.', gym: dow });
    }

    // fortnightly / monthly
    PERIODIC.forEach(p => {
      if (p.manual || k < p.first) return;
      const d = parseKey(k);
      let hit = false;
      if (p.id === 'F1') hit = dow === 0 && diffDays(p.first, k) % 14 === 0;
      if (p.id === 'M1') hit = d.getDate() === 1;
      if (p.id === 'M2') hit = dow === 1 && d.getDate() <= 7;
      if (p.id === 'M3') hit = dow === 6 && d.getDate() <= 7;
      if (hit) add({ id: p.id, time: p.time, min: p.min, cat: 'monthly', title: p.title, detail: p.when, items: p.items });
    });

    // one-time setup
    SETUP.filter(s => s.date === k).forEach(s => add({ id: s.id, time: s.time, min: s.min, cat: 'setup', title: 'Setup: ' + s.title, detail: 'Done when: ' + s.done, items: s.items }));

    out.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
    return out;
  }

  // ---------------------------------------------------------------------------
  //  CALENDAR REMINDERS (.ics, Asia/Kolkata)
  // ---------------------------------------------------------------------------
  const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function fold(line) {
    const enc = new TextEncoder();
    if (enc.encode(line).length <= 75) return line;
    const parts = []; let cur = ''; let curLen = 0; let limit = 75;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (curLen + n > limit) { parts.push(cur); cur = ''; curLen = 0; limit = 74; }
      cur += ch; curLen += n;
    }
    parts.push(cur);
    return parts.join('\r\n ');
  }
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  const dt = (k, t) => k.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';

  function buildICS(cfg) {
    cfg = cfg || {};
    const start = cfg.start || '2026-12-21';
    const on = Object.assign({ meal: true, water: true, gym: true, prep: true, log: true, weekly: true, monthly: true, setup: true }, cfg.notify || {});
    const lead = Number(cfg.leadMin || 0);
    const events = [];

    // Weekly-repeating items: collect the first week and merge identical ones across weekdays.
    const groups = new Map();
    for (let i = 0; i < 7; i++) {
      const k = addDays(start, i);
      itemsForDate(k, cfg).forEach(it => {
        if (it.cat === 'setup' || it.cat === 'monthly') return;
        if (!on[it.cat]) return;
        const sig = [it.time, it.title, it.detail, it.min].join('|');
        if (!groups.has(sig)) groups.set(sig, { it, first: k, days: [] });
        groups.get(sig).days.push(BYDAY[parseKey(k).getDay()]);
      });
    }
    groups.forEach(g => events.push({ it: g.it, start: g.first, rrule: 'FREQ=WEEKLY;BYDAY=' + g.days.join(',') }));

    if (on.monthly) PERIODIC.filter(p => !p.manual).forEach(p => {
      const rr = { F1: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=SU', M1: 'FREQ=MONTHLY;BYMONTHDAY=1', M2: 'FREQ=MONTHLY;BYDAY=1MO', M3: 'FREQ=MONTHLY;BYDAY=1SA' }[p.id];
      events.push({ it: { id: p.id, time: p.time, min: p.min, title: p.title, detail: p.when, items: p.items }, start: p.first, rrule: rr });
    });
    if (on.setup) {
      const today = cfg.today || '0000-00-00';
      SETUP.filter(s => s.date >= today).forEach(s => events.push({ it: { id: s.id, time: s.time, min: s.min, title: 'Setup: ' + s.title, detail: 'Done when: ' + s.done, items: s.items }, start: s.date }));
    }

    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Reclock//Life Reset//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:Reclock', 'X-WR-TIMEZONE:Asia/Kolkata',
      'BEGIN:VTIMEZONE', 'TZID:Asia/Kolkata', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0530', 'TZOFFSETTO:+0530', 'TZNAME:IST', 'END:STANDARD', 'END:VTIMEZONE'];
    events.forEach(e => {
      const it = e.it;
      const desc = [it.detail].concat((it.items || []).map(x => '• ' + x)).filter(Boolean).join('\n');
      const uid = 'reclock-' + it.id + '-' + hash(it.time + it.title + (e.rrule || e.start)) + '@pksrathore.github.io';
      L.push('BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + stamp,
        'DTSTART;TZID=Asia/Kolkata:' + dt(e.start, it.time),
        'DTEND;TZID=Asia/Kolkata:' + dt(e.start, addMin(it.time, Math.max(5, it.min || 5))),
        'SUMMARY:' + icsEsc(it.title));
      if (e.rrule) L.push('RRULE:' + e.rrule);
      if (desc) L.push('DESCRIPTION:' + icsEsc(desc));
      L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(it.title), 'TRIGGER:' + (lead ? `-PT${lead}M` : 'PT0M'), 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }

  const Plan = {
    WARMUP, COOLDOWN, GYM, GYM_HABITS, GYM_WEIGHTS, GYM_SAFETY, CHECKPOINTS,
    TARGETS, TARGET_NOTES, MENU, SNACK2, NIGHT_PREP, CHICKEN_PLAN, WEEKLY, PERIODIC, SETUP, TRIGGERS, REF, DAYS,
    itemsForDate, buildICS, programWeek, mondayOf,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Plan;
  else root.Plan = Plan;
})(typeof window !== 'undefined' ? window : globalThis);
