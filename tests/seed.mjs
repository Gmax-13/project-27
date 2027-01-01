/** Made-up data for tests and screenshots only. It is never part of the app. */
export function seed(today) {
  const add = (s, n) => { const [y, m, d] = s.split('-').map(Number), x = new Date(y, m - 1, d + n, 12); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }
  const H = [['daily-bible', 'Read a Bible chapter', '📖', 'lilac', 'bible'], ['daily-gym', 'Go to the gym', '🏋️', 'coral', 'gym'], ['daily-project', 'Project work', '💻', 'blue', 'project'], ['h4', '2 litres of water', '💧', 'yellow'], ['h5', 'Read 10 pages', '🌿', 'green'], ['h6', 'Stretch', '🧘', 'pink'], ['h7', 'Vitamins', '💊', 'teal'], ['h8', 'In bed by 11', '😴', 'orange']]
  const habits = H.map(([id, name, icon, color, kind]) => ({ id, name, icon, color, ...(kind && { kind }) })), days = {}
  for (let i = 0; i < 40; i++) days[add(today, -i)] = { habits: habits.filter((_, j) => (i * 3 + j * 5) % 7 < (i ? 5 : 4)).map(h => h.id), top: [null, null, null], meals: {}, mood: (i * 7) % 5, energy: 64, water: 3 + (i * 2) % 6, sleep: 6 + (i % 4) * .5, steps: 4200, noSpend: i % 3 === 0 }
  days[today] = { ...days[today], mood: 1, water: 3, sleep: 7, bible: ['PSA', 23], top: [{ text: 'Finish the client edit', done: true }, { text: 'Send two pitches', done: false }, { text: 'Book the train', done: false }], meals: { Breakfast: 'Oats', Lunch: 'Dal and rice' } }
  // A year of weigh-ins and meals, with gaps like real life has.
  for (let i = 0; i < 365; i++) {
    const day = (days[add(today, -i)] ??= { habits: [], top: [null, null, null], meals: {}, sleep: 6 + (i * 5) % 5 * .5, water: 4 + (i * 3) % 6, steps: 3500 + (i * 2137) % 7000 }), wob = ((i * 37) % 11 - 5) / 9
    if (i % 5 !== 3) day.weight = Math.round((74.2 + Math.min(i, 220) * .045 + wob) * 10) / 10
    if (i && i % 9 !== 4) day.food = { Lunch: { from: 'a day of food', items: [{ name: 'Everything', portion: '', kcal: 1850 + (i * 271) % 800, protein: 95 + (i * 53) % 70 }] } }
  }
  days[today].food = { Breakfast: { from: 'Oats', items: [{ name: 'Oats', portion: '1 bowl, 250 g', kcal: 290, protein: 11 }] }, Lunch: { from: 'Dal and rice', items: [{ name: 'Dal', portion: '1 cup, 200 g', kcal: 210, protein: 12 }, { name: 'Rice', portion: '1.5 cups, 240 g', kcal: 310, protein: 6 }] } }
  const m = today.slice(0, 7), st = (n, k) => Array.from({ length: n }, (_, i) => ({ id: `s${n}${k}${i}`, text: `Step ${i + 1}`, done: i < k, ...(i < k && { doneOn: today }) }))
  return {
    version: 1, ready: true, profile: { name: 'Sam', word: 'Steady', vision: 'Someone who sleeps well, saves on autopilot and says yes to more adventures.', currency: 'EUR' },
    settings: { theme: 'alpine', scene: 'mountain', sound: false, layouts: {}, waterGoal: 8, sleepGoal: 8, stepGoal: 8000, workoutGoal: 3, autoFood: true, calendar: true }, body: [{ height: 174, born: 1999, sex: 'male', activity: 'medium', target: 70 }], foods: {}, banked: 0, quotes: [], habits, days,
    todos: [{ id: 't1', text: 'Call the dentist', date: today, done: false }, { id: 't2', text: 'Water the plants', date: add(today, -1), done: false }],
    goals: [{ id: 'g1', title: 'Run a 10k', color: 'coral', steps: st(5, 2) }, { id: 'g2', title: 'Save my first 5,000', color: 'yellow', steps: st(4, 3) }, { id: 'g3', title: 'Read 24 books', color: 'green', steps: st(4, 1) }],
    big: [['Run a half marathon', 1], ['Launch my own app', 1], ['Save 10,000', 0], ['Read the whole New Testament', 0], ['Learn to swim properly', 0]].map(([title, done], i) => ({ id: `big${i}`, title, done: !!done, ...(done && { doneOn: today }), ...(i === 2 && { why: 'So I can choose my next step freely' }) })),
    bucket: [{ id: 'b1', text: 'See the northern lights', done: false }, { id: 'b2', text: 'Swim at sunrise', done: true, doneOn: today }], wheel: [7, 6, 8, 7, 5, 6, 8, 4],
    plans: [['Team call', 0, 570, 630, 'blue'], ['Deep work', 1, 540, 720, 'blue'], ['Pilates', 2, 480, 540, 'green'], ['Client edit', 2, 600, 750, 'blue'], ['Review', 2, 690, 750, 'pink'], ['Film day', 3, 600, 900, 'blue'], ['Long walk', 5, 600, 690, 'green']].map(([title, o, start, end, color], i) => ({ id: `p${i}`, title, start, end, color, date: add(today, o - ((new Date(`${today}T12:00`).getDay() + 6) % 7)) })),
    workouts: [{ id: 'w1', date: today, type: 'Gym', mins: 60 }, { id: 'w2', date: today, type: 'Walk', mins: 30 }], groceries: [{ id: 'gr1', text: 'Oats', done: false }, { id: 'gr2', text: 'Lemons', done: true }],
    jar: { saved: 4900, goal: 5000 }, income: [{ id: 'i1', name: 'Salary', amount: 2800, month: m }, { id: 'i2', name: 'Freelance', amount: 450, month: m }],
    spends: [['Rent', 950, 'home'], ['Groceries', 310, 'food'], ['Fuel', 90, 'transport'], ['Shoes', 240, 'shopping'], ['Cinema', 35, 'fun']].map(([name, amount, cat], i) => ({ id: `x${i}`, name, amount, cat, date: `${m}-01` })),
    cats: [['Home', 800], ['Food', 400], ['Transport', 150], ['Shopping', 200], ['Fun', 150], ['Health', 80], ['Other', 100]].map(([name, limit]) => ({ id: name.toLowerCase(), name, limit })),
    subs: [{ id: 'q1', name: 'Music', amount: 11, from: m }, { id: 'q2', name: 'Cloud storage', amount: 3, from: m }], bills: [{ id: 'b1', name: 'Electricity', amount: 64.5, due: `${m}-12`, repeat: 'monthly', paid: {} }, { id: 'b2', name: 'Internet', amount: 39, due: `${m}-01`, repeat: 'monthly', paid: { [`${m}-01`]: 39 } }, { id: 'b3', name: 'Car insurance', amount: 310, due: `${m}-28`, repeat: 'yearly', paid: {} }],
    wishes: [{ id: 'z1', name: 'New camera', price: 900, saved: 320 }, { id: 'z2', name: 'Weekend away', price: 400, saved: 400 }],
    projects: [{ id: 'pr1', name: 'Portfolio site', status: 'Active', deadline: add(today, 20), color: 'blue' }, { id: 'pr2', name: 'Learn Rust', status: 'Idea', color: 'orange' }, { id: 'pr3', name: 'Budget app', status: 'Active', deadline: add(today, 6), color: 'lilac' }],
    tasks: [{ id: 'k1', text: 'Write the about page', projectId: 'pr1', due: today, priority: 1, done: false }, { id: 'k2', text: 'Pick fonts', projectId: 'pr1', priority: 3, done: true, doneOn: today }, { id: 'k3', text: 'Fix login bug', projectId: 'pr3', due: add(today, -1), priority: 1, done: false }, { id: 'k4', text: 'Email the accountant', due: add(today, 3), priority: 2, done: false }],
    board: [{ id: 'v1', kind: 'word', text: 'Steady', x: 42, y: 60, rot: -5, z: 1, w: 200 }, { id: 'v2', kind: 'note', text: 'One small step a day', color: 'yellow', x: 8, y: 14, rot: -3, z: 2, w: 190 }, { id: 'v3', kind: 'sticker', text: 'heart', x: 34, y: 20, rot: 6, z: 3, w: 74 }],
    resets: {},
  }
}
