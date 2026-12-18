/* Arc Log: short "how to" steps (English) for each exercise pattern.
   Same logic as howto.js (Hinglish). Keep both files in step when adding exercises. */
(() => {
  const S = (...a) => a;
  const press = (where, what) => S(
    `Lie on the ${where}. Keep your feet planted on the floor, squeeze your shoulders back and lift your chest a little.`,
    `Grip the ${what} a little wider than your shoulders. Keep your wrists straight.`,
    `Breathe in and slowly lower the ${what} to the middle of your chest. Keep your elbows about 45 degrees from your body.`,
    'Keep your chest tight, breathe out and push the weight straight up until your arms are straight.',
    'Pause at the top for a moment, then do the next rep. Don\'t let your lower back lift off the bench.');
  const fly = where => S(
    `Lie on the ${where} with a dumbbell in each hand above your chest, palms facing each other.`,
    'Keep a slight bend in your elbows. This bend should not change during the rep.',
    'Breathe in and let your arms open out and down in an arc until you feel a good stretch in your chest.',
    'Squeeze your chest and bring the dumbbells back up in the same arc, as if hugging a big tree.',
    'Don\'t go too low. If your shoulders hurt, shorten the range.');
  const cable = dir => S(
    'Set both pulleys ' + (dir === 'low' ? 'at the lowest point' : dir === 'high' ? 'at the highest point' : 'at shoulder height') + ' and grab the handles.',
    'Stand in the middle and take one step forward. One foot slightly ahead, body leaning slightly forward.',
    'Keep a slight bend in your elbows and bring your hands together in an arc ' + (dir === 'low' ? 'from low up to chest height' : dir === 'high' ? 'from high down to in front of your waist' : 'in front of your chest') + '.',
    'When your hands meet, squeeze your chest for 1 second.',
    'Slowly, with control, let your arms open back out.');
  const pushup = extra => S(
    'Place your hands on the floor under your shoulders, legs straight behind you. Your body is one straight line from head to heels.',
    ...(extra ? [extra] : []),
    'Keep your stomach and hips tight; don\'t let your lower back sag.',
    'Bend your elbows and lower your chest close to the floor.',
    'Push the floor away with your hands and come back up.');
  const dip = extra => S(
    'Grip the bars ' + (extra === 'ring' ? '(rings) ' : '') + 'and lift your body up with straight arms.',
    ...(extra === 'weighted' ? ['Hang a plate or dumbbell from a dip belt.'] : []),
    'Lean your body slightly forward so the work goes to your chest.',
    'Bend your elbows and go down slowly until your shoulders are near elbow height.',
    'Push with your hands to come back up. Keep your shoulders away from your ears.');
  const machine = angle => S(
    'Set the seat height so the handles are level with the middle of your chest.',
    'Keep your back against the pad and feet on the floor.',
    `Hold the handles and breathe out as you push ${angle} until your arms are almost straight.`,
    'Squeeze your chest at the end and pause for a moment.',
    'Breathe in and let the weight come back slowly; don\'t let the stack drop.');

  function chest(ex) {
    const n = ex.name.toLowerCase();
    const where = n.includes('incline') ? 'incline bench (about 30°)' : n.includes('decline') ? 'decline bench (head down)' : n.includes('floor press') ? 'floor' : 'flat bench';
    const what = n.includes('dumbbell') ? 'dumbbells' : n.includes('smith') ? 'Smith machine bar' : 'barbell';
    if (n.includes('pec deck') || n === 'machine fly') return S('Set the seat so the pads are at chest height.', 'Sit with your back against the pad, hands or elbows on the pads.', 'Breathe out and bring the pads together in front of your chest.', 'Squeeze your chest in the middle for 1 second.', 'Slowly let the pads open back until you feel a stretch in your chest.');
    if (n.includes('single-arm cable')) return S('Set one pulley at shoulder height and grab the handle with one hand.', 'Stand side-on to the machine, feet firm.', 'With a slight bend in the elbow, bring your hand in an arc to the middle of your chest.', 'Squeeze your chest there and pause.', 'Go back slowly. After all reps, switch hands.');
    if (n.includes('cable') || n.includes('crossover')) return cable(n.includes('low to high') || n.includes('incline') ? 'low' : n.includes('high to low') ? 'high' : 'mid');
    if (n.includes('push-up')) return pushup(n.includes('incline') ? 'Put your hands on a box or bench, feet on the floor.' : n.includes('decline') ? 'Put your feet on a box or bench, hands on the floor.' : n.includes('knee') ? 'Rest your knees on the floor; body straight from knees to head.' : n.includes('diamond') ? 'Put both hands close together under your chest, fingers making a diamond shape.' : n.includes('wide') ? 'Place your hands much wider than your shoulders.' : n.includes('weighted') ? 'Have someone place a plate on your upper back.' : n.includes('plyo') ? 'Push up hard enough that your hands leave the floor, then land softly.' : '');
    if (n.includes('dip')) return dip(n.includes('ring') ? 'ring' : n.includes('weighted') ? 'weighted' : '');
    if (n.includes('pullover')) return S('Lie across a flat bench with only your upper back on it.', 'Hold one dumbbell with both hands above your chest, elbows slightly bent.', 'Breathe in and lower the dumbbell behind your head in an arc.', 'Feel the stretch in your chest and lats.', 'Breathe out and bring it back over your chest in the same arc.');
    if (n.includes('fly')) return fly(where);
    if (n.includes('squeeze')) return S('Lie on a flat bench and hold both dumbbells pressed together above your chest.', 'Keep pressing the dumbbells into each other through the whole rep.', 'Slowly lower them to your chest.', 'Keep pressing them together as you push up.', 'Squeeze your chest even harder at the top.');
    if (n.includes('svend')) return S('Hold two small plates pressed between your palms in front of your chest.', 'Stand straight, stomach tight.', 'Keep pressing the plates and push your arms straight forward.', 'Pause in front for a moment and squeeze your chest.', 'Slowly bring them back to your chest.');
    if (n.includes('landmine')) return S('Fix one end of a barbell in a landmine (or a corner) and hold the other end near your shoulder.', 'Feet shoulder-width apart, body leaning slightly forward.', 'Push the bar forward and up until your arm is straight.', 'Squeeze your chest at the top and pause.', 'Slowly bring it back to your shoulder.');
    if (n.includes('band')) return S('Tie the band behind you to something solid at chest height.', 'Hold the handles and take a step forward so the band has tension.', 'Push your hands straight forward from your chest.', 'Squeeze your chest at the front.', 'Bring them back slowly; don\'t let the band snap back.');
    if (ex.equip === 'Machine') return machine(n.includes('incline') ? 'forward and up' : n.includes('decline') ? 'forward and down' : 'forward');
    return press(where, what);
  }

  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

  function back(ex) {
    if (ex.name === 'Shoulder Blade Squeeze') return ['Stand or sit tall, arms by your sides, shoulders relaxed.', 'Chest slightly up, neck straight.', 'Pull both shoulder blades back and down, as if squeezing a pencil between them.', 'Hold the squeeze for 3 to 5 seconds.', 'Release slowly and repeat. Don\'t shrug your shoulders up toward your ears.'];
    const n = ex.name.toLowerCase();
    if (n.includes('pull-up') || n.includes('chin-up')) return S(
      n.includes('assisted') ? 'Set the weight on the machine (more weight means more help) and put your knees on the pad.' : 'Grip the bar ' + (n.includes('chin') || n.includes('reverse') ? 'with palms facing you' : n.includes('neutral') ? 'with palms facing each other' : n.includes('wide') ? 'much wider than your shoulders' : 'a little wider than your shoulders') + '.',
      ...(n.includes('weighted') ? ['Hang a plate from a dip belt.'] : []),
      'Hang straight, pull your shoulders down away from your ears and keep your stomach tight.',
      'Pull your elbows down and back and lift your body until your chin is above the bar.',
      'Lower slowly until your arms are almost straight. Don\'t swing.');
    if (n.includes('pulldown') && !n.includes('straight')) return S(
      n.includes('band') ? 'Tie the band to something solid up high and kneel down.' : 'Set the seat and thigh pad so your legs don\'t move when you sit.',
      'Grip the bar or handle ' + (n.includes('reverse') ? 'with palms facing you' : n.includes('close') ? 'close, with a V-handle' : n.includes('single') ? 'with one hand' : 'wider than your shoulders') + '.',
      'Chest up a little, body leaning back slightly.',
      'Bring your elbows down and back and pull the bar to your upper chest.',
      'Squeeze your lats and pause, then let your arms straighten slowly upward.');
    if (n.includes('straight-arm') || n.includes('pullover')) return S('Set the cable at the highest point and grab the ' + (n.includes('rope') ? 'rope' : 'straight bar') + '.', 'Take a step back, hinge slightly at the waist, arms almost straight.', 'Keeping your arms straight, pull the bar down in an arc to your thighs.', 'Squeeze your lats at the bottom.', 'Take it back up slowly.');
    if (n.includes('deadlift') || n.includes('rack pull') || n.includes('good morning')) return n.includes('good morning') ? S('Rest the barbell on your upper back, feet shoulder-width apart.', 'Knees slightly bent, back straight.', 'Push your hips back and bend forward at the waist until you feel a stretch in your hamstrings.', 'Keeping your back straight, bring your hips forward and stand back up.', 'Use a light weight; this is a form exercise.') : S(
      n.includes('trap bar') ? 'Stand in the middle of the trap bar, handles at your sides.' : n.includes('dumbbell') ? 'Place both dumbbells on the floor in front of your feet.' : n.includes('rack') ? 'Set the rack pins near your knees and stand in front of the bar.' : n.includes('deficit') ? 'Stand on a small platform, bar over the middle of your feet.' : 'Stand in front of the bar, bar over the middle of your feet.' + (n.includes('sumo') ? ' Feet very wide, toes out.' : ''),
      'Push your hips back and grip the bar. Back straight, chest up, shoulders slightly ahead of the bar.',
      'Push the floor away with your legs and lift the bar keeping it close to your legs.',
      'Stand tall at the top and bring your hips forward. Don\'t lean back.',
      'Push your hips back and lower the bar along the same path.');
    if (n.includes('extension') || n.includes('superman') || n.includes('hyper')) return n.includes('superman') ? S('Lie face down on a mat, arms straight in front.', 'Lift your arms, chest and legs off the floor together.', 'Hold for 2 seconds at the top and squeeze your lower back.', 'Come back down slowly.') : S(
      n.includes('reverse') ? 'Lie face down on the machine, hips at the edge, legs hanging down.' : 'Lock your feet in the bench, hips over the pad.' + (n.includes('weighted') ? ' Hold a plate against your chest.' : ''),
      n.includes('reverse') ? 'Keeping your legs straight, lift them up behind you until your body is in one line.' : 'Bend down at the waist, keeping your back straight.',
      n.includes('reverse') ? 'Squeeze your glutes and lower back at the top.' : 'Lift up with your lower back and glutes until your body is in one straight line.',
      'Don\'t lean back too far. Go back down slowly.');
    if (n.includes('face pull')) return S('Set the cable at face height and grab the rope with both hands.', 'Take a step back, arms straight in front.', 'Pull the rope toward your face, hands splitting apart beside your ears.', 'Squeeze the back of your shoulders.', 'Go back slowly.');
    return S(
      n.includes('seated') || n.includes('machine') || n.includes('hammer') || n.includes('single-arm cable') ? 'Sit on the seat, chest against the pad or feet planted on the platform.' : n.includes('inverted') ? 'Lie under the bar and grab it, body in a straight line.' : n.includes('renegade') ? 'Get into a plank on two dumbbells.' : n.includes('one-arm') || n.includes('meadows') ? 'One hand and one knee on the bench, the weight in your other hand.' : n.includes('chest-supported') || n.includes('seal') ? 'Lie face down on a bench, arms hanging down.' : n.includes('band') ? 'Sit on the floor, loop the band around your feet and hold the handles.' : 'Bend forward at the waist, back straight, knees slightly bent.',
      'Shoulders down and back, stomach tight.',
      'Pull your elbows back and bring the weight toward your stomach or waist.',
      'Squeeze your shoulder blades together and hold for 1 second.',
      'Slowly straighten your arms again. Don\'t jerk.');
  }

  /* ---------- Legs ---------- */
  function legs(ex) {
    if (ex.name === 'Quad Stretch (seconds)') return ['Stand tall and hold a wall or chair for balance.', 'Bend one knee and use the same-side hand to pull your heel toward your hips.', 'Keep both knees close together, the bent knee pointing down.', 'Feel a gentle stretch in the front of the thigh and hold for 20 to 30 seconds, without pain.', 'Release slowly and repeat with the other leg.'];
    if (ex.name === 'Hamstring Stretch (seconds)') return ['Put one foot forward, heel on the floor, toes up, knee straight.', 'Bend the back knee slightly and rest your hands on your thigh.', 'Keeping your back straight, hinge forward from the hips until you feel a stretch in the back of the thigh.', 'Hold for 20 to 30 seconds; do not bounce.', 'Come up slowly and repeat with the other leg.'];
    if (ex.name === 'Calf Stretch (seconds)') return ['Stand facing a wall with both hands on it.', 'Step one foot back, knee straight and heel pressed into the floor.', 'Bend the front knee and lean your body toward the wall.', 'Feel the stretch in the back calf and hold for 20 to 30 seconds.', 'Release slowly and repeat with the other leg.'];
    if (ex.name === 'Sit-to-Stand (Bench)') return ['Sit on the front half of a bench, feet flat and hip-width apart, a little behind your knees.', 'Cross your arms on your chest or hold them straight out in front.', 'Lean your chest slightly forward and push through your whole foot to stand up tall.', 'Squeeze your glutes at the top, then sit back down slowly and with control, touching the bench lightly.', 'Don\'t drop onto the bench or push off with your hands. To make it easier use a higher bench; to make it harder hold a dumbbell.'];
    const n = ex.name.toLowerCase(), one = n.includes('single-leg') || n.includes('pistol');
    const load = n.includes('smith') ? 'Smith machine bar' : n.includes('dumbbell') ? 'dumbbell' : n.includes('kettlebell') ? 'kettlebell' : n.includes('barbell') ? 'barbell' : '';
    if (n.includes('tibialis')) return S('Stand with your back against a wall, feet one or two steps away from it.', 'Keep your heels on the floor and pull your toes up as far as you can.', 'Hold for 1 second at the top and feel the muscle at the front of your shin.', 'Lower your toes slowly, lightly touch the floor and do the next rep.');
    if (n.includes('wall sit')) return S('Stand with your back flat against a wall, feet a little away from it.', 'Slide your back down the wall until your thighs are level with the floor.', 'Keep your knees right above your ankles, at 90 degrees.', 'Don\'t rest your hands on your knees. Keep breathing and hold until the time is up.');
    if (n.includes('calf')) return S(
      n.includes('seated') ? 'Sit on the machine, tighten the pad over your knees, balls of your feet on the edge of the platform.' : n.includes('donkey') ? 'Bend forward at the waist on the machine or a bench, balls of your feet on the edge of a step.' : n.includes('leg press') ? 'Sit in the leg press and put only the balls of your feet on the bottom edge of the platform, knees almost straight.' : n.includes('smith') ? 'Rest the Smith machine bar on your shoulders and plant the balls of your feet on the edge of a step or plate.' : `Put the ball${one ? ' of one foot' : 's of your feet'} on the edge of a step${n.includes('machine') ? ', shoulders under the machine pads' : ''}, heels in the air.`,
      'Let your heels drop slowly until you feel a good stretch in your calves.',
      n.includes('leg press') ? 'Push the platform away with the balls of your feet, as if standing on your toes.' : 'Rise up on your toes as high as you can.',
      'Hold for 1-2 seconds at the top and squeeze your calves.', 'Lower slowly. Don\'t bounce through the reps.');
    if (n.includes('leg extension')) return S('Sit on the machine, back against the pad, knees at the edge of the seat.', `Set the leg pad just above your ankles${one ? '; work one leg at a time' : ''}.`, 'Hold the handles and straighten your legs up until your knees are almost straight.', 'Squeeze your quads for 1 second at the top.', 'Lower slowly; don\'t let the weight crash down.');
    if (n.includes('nordic')) return S('Kneel on a mat with your heels held down by a partner or under a pad.', 'Keep your body in one straight line from knees to head.', 'Fall forward as slowly as you can, braking with your hamstrings.', 'At the bottom, catch yourself with your hands and give a light push to come back up.');
    if (n.includes('glute ham')) return S('Lock your feet in the GHR machine, knees just behind the pad.', 'Keeping your body straight, lower forward and down from the hips.', 'Pull your body back up with your hamstrings and glutes.', 'At the top, bend your knees to bring your body upright, then go back down slowly.');
    if (n.includes('leg curl')) return S(
      n.includes('lying') ? 'Lie face down on the machine, knees slightly past the edge of the bench.' : n.includes('seated') ? 'Sit on the machine and tighten the thigh pad over your knees.' : 'Stand facing the machine and set the pad behind the heel of one leg.',
      'The pad should sit just above your ankles; hold the handles.',
      'Curl your heels toward your hips and pull the weight up.', 'Squeeze your hamstrings for 1 second.', 'Straighten slowly; don\'t let your hips lift.');
    if (n.includes('leg press')) return S(
      n.includes('horizontal') ? 'Sit on the seat with your feet on the platform, shoulder-width apart.' : 'Press your back and hips fully into the seat, feet on the platform shoulder-width apart.',
      one ? 'Put one foot in the middle of the platform, the other on the floor or to the side.' : 'Release the safety handles and take the weight with your legs.',
      'Bend your knees and let the platform come down until your knees are at about 90 degrees.',
      'Push through your heels and press the platform back up.', 'Don\'t fully lock your knees at the top. Don\'t let your lower back lift off the seat.');
    if (/hack|pendulum|v-squat|belt squat/.test(n)) return S(
      n.includes('belt') ? 'Strap the belt around your waist and stand on the platform with feet shoulder-width apart.' : `Stand in the machine ${n.includes('reverse') ? 'facing the chest pad' : 'with your back against the pad'}, shoulders under the pads.`,
      'Place your feet slightly forward on the platform, shoulder-width apart.', 'Bend your knees and hips and lower slowly, knees in line with your toes.',
      'Go as low as is comfortable, back stuck to the pad.', 'Push through your heels and whole foot to come back up.');
    if (n.includes('sissy')) return S('Hold something lightly and stand on the balls of your feet.', 'Push your knees forward and lean your body back, a straight line from knees to head.', 'Go as low as is comfortable and feel the stretch in your quads.', 'Come back up using your quads, hips kept forward.');
    if (n.includes('pistol')) return S('Stand on one leg, the other leg straight out in front in the air.', 'Hold your arms forward for balance.', 'Slowly sit all the way down on one leg; don\'t let your heel lift.', 'Push through your heel and stand back up.');
    if (n.includes('box jump')) return S('Stand in front of the box, feet shoulder-width apart.', 'Swing your arms back and drop your hips a little.', 'Swing your arms forward and jump onto the box with both feet.', 'Land on the box with soft knees and stand up straight.', 'Step down, don\'t jump down.');
    if (n.includes('step-up')) return S(`Stand in front of a bench or box${load ? ', a ' + load + ' in hand' : ''}.`, 'Put one whole foot on the box.', 'Push through the heel of the top foot and stand up on the box.', 'Come down slowly with control, using the same leg.', 'Do all reps on one side, then switch legs.');
    if (n.includes('split squat')) return S(
      n.includes('bulgarian') ? 'Stand two steps in front of a bench and rest the top of your back foot on it.' : n.includes('smith') ? 'Rest the Smith bar on your shoulders and stand in a long stride, one foot forward, one back.' : 'Stand in a long stride, one foot forward, one back.',
      load && !n.includes('smith') ? `Hold a ${load} in each hand at your sides.` : 'Chest up, stomach tight.',
      'Lower your back knee straight down toward the floor.', 'Keep your front knee in line with your toes, heel on the floor.', 'Push through your front heel to come up. Finish one side, then switch legs.');
    if (n.includes('lunge')) return S(
      `Stand up straight${n.includes('barbell') ? ', barbell on your shoulders' : load ? ', a ' + load + ' in hand' : ', hands on your hips'}.`,
      n.includes('lateral') ? 'Take a big step out to the side with one leg.' : n.includes('curtsy') ? 'Step one leg diagonally behind the other.' : n.includes('reverse') ? 'Take a big step back with one leg.' : 'Take a big step forward with one leg.',
      n.includes('lateral') ? 'Bend that knee and sit your hips back; keep the other leg straight.' : 'Bend both knees and lower until your back knee is near the floor.',
      n.includes('walking') ? 'Push off the front foot to stand and take the next step with the other leg.' : 'Push through the heel of the working leg to return to the start.',
      'Keep your chest up; don\'t let your knee cave inward.');
    if (n.includes('squat')) {
      const set = n.includes('front') ? 'Rest the barbell on the front of your shoulders, near your throat, elbows up.' : n.includes('zercher') ? 'Hold the barbell in the crook of your elbows, against your chest.' : n.includes('overhead') ? 'Grip the barbell wide and hold it overhead with straight arms.' : n.includes('safety') ? 'Rest the safety bar on your shoulders and hold the handles in front.' : n.includes('goblet') ? `Hold the ${n.includes('kettlebell') ? 'kettlebell' : 'dumbbell'} in front of your chest with both hands.` : n.includes('dumbbell') ? 'Hold a dumbbell in each hand at your sides.' : n.includes('smith') ? 'Rest the Smith machine bar on your upper back, feet slightly forward.' : n.includes('bodyweight') || n.includes('jump') ? 'Hold your arms forward or in front of your chest.' : 'Rest the barbell on your upper back, unrack it and take one or two steps back.';
      return S(set, 'Feet shoulder-width apart, toes turned slightly out.',
        n.includes('box') ? 'Push your hips back and sit lightly on the box; don\'t relax your body.' : 'Push your hips back and down and sit until your thighs are level with the floor or lower.',
        n.includes('pause') ? 'Hold for 2 seconds at the very bottom, stomach tight.' : 'Keep your knees in line with your toes, back straight and chest up.',
        n.includes('jump') ? 'Jump up with full power and land with soft knees.' : 'Push through your heels and whole foot to stand back up.');
    }
    if (n.includes('deadlift')) return S(
      n.includes('dumbbell') ? 'Stand straight with a dumbbell in each hand.' : n.includes('single-leg') ? 'Stand on one leg with the weight in one or both hands.' : 'Stand straight holding the barbell with a shoulder-width grip.',
      n.includes('stiff') ? 'Keep your knees almost straight, just not locked.' : 'Keep a slight bend in your knees.',
      n.includes('single-leg') ? 'Push your hips back and lean forward, letting the other leg rise straight behind you.' : 'Push your hips back and slide the weight down close to your legs.',
      'Keep your back straight. Only go down until you feel a good stretch in your hamstrings.', 'Squeeze your glutes, bring your hips forward and stand up straight.');
    if (n.includes('pull-through')) return S('Set the cable at the lowest point, hold the rope between your legs and stand facing away from the machine.', 'Walk two steps forward, feet slightly wider than your shoulders.', 'Push your hips back and let the rope travel back between your legs.', 'Squeeze your glutes, bring your hips forward and stand up straight.');
    if (n.includes('kickback')) return S(n.includes('machine') ? 'Rest your chest on the machine pad, one foot on the plate.' : 'Set the cable low, strap it to your ankle and face the machine.', 'Stomach tight, back straight.', 'Push your leg back and up and squeeze your glute.', 'Hold for 1 second at the top, then bring it back slowly. Finish one side, then switch legs.');
    if (n.includes('adduction')) return S('Sit on the machine with the pads on the inside of your legs, legs apart.', 'Keep your back against the seat.', 'Squeeze your thighs inward and bring the pads together.', 'Pause for a moment and open back slowly.');
    if (n.includes('abduction')) return S(n.includes('cable') ? 'Set the cable low, strap it to the ankle of your outer leg, machine at your side.' : 'Sit on the machine with the pads on the outside of your legs.', 'Keep your body straight and stomach tight.', n.includes('cable') ? 'Keeping your leg straight, lift it out to the side.' : 'Push your thighs outward to open the pads.', 'Squeeze the muscle at the side of your hips and bring it back slowly.');
    if (n.includes('lateral walk')) return S('Put the band above your knees or around your ankles.', 'Feet shoulder-width apart, knees slightly bent, hips slightly back.', 'Take a small step to the side with one foot and follow with the other; don\'t let the band go slack.', 'A few steps one way, then the same number back the other way.');
    if (n.includes('frog')) return S('Lie on your back with the soles of your feet together, knees out.', 'Bring your heels close to your hips.', 'Squeeze your glutes and lift your hips.', 'Hold for 1 second at the top and lower slowly.');
    if (n.includes('bridge') || n.includes('hip thrust')) {
      const thrust = n.includes('thrust');
      return S(
        thrust ? (n.includes('machine') ? 'On the machine, put your upper back against the pad and the belt over your hips.' : 'Sit on the floor with your upper back against the edge of a bench.') : 'Lie on your back on the floor, knees bent, feet on the floor.',
        n.includes('smith') ? 'Place the Smith bar over your hips, with a pad.' : n.includes('barbell') || (thrust && !n.includes('machine') && !one) ? 'Place the barbell over your hip bones, with a pad.' : one ? 'One foot on the floor, the other leg straight in the air.' : n.includes('machine') ? 'Hold the handles and put your feet on the platform, shoulder-width apart.' : 'Arms on the floor at your sides.',
        'Push through your heels and lift your hips until your body is a straight line from knees to shoulders.',
        'Squeeze your glutes hard for 1-2 seconds at the top. Don\'t arch your lower back too much.', 'Lower your hips slowly and do the next rep.');
    }
    return null;
  }

  /* ---------- Shoulders ---------- */
  function shoulders(ex) {
    const n = ex.name.toLowerCase(), one = n.includes('single-arm');
    const tool = n.includes('kettlebell') ? 'kettlebell' : n.includes('smith') ? 'Smith machine bar' : n.includes('machine') ? 'machine handles' : n.includes('cable') ? 'cable handle' : n.includes('barbell') || /overhead press|push press|z press|behind-the-neck|landmine/.test(n) ? 'barbell' : n.includes('plate') ? 'plate' : n.includes('band') ? 'band' : 'dumbbell';
    if (n.includes('dip')) return S('Grip the parallel bars and lift your body up with straight arms.', ...(n.includes('weighted') ? ['Hang a plate or dumbbell from a dip belt.'] : []), 'Keep your body upright, not leaning forward, so the work goes to your shoulders and triceps.', 'Bend your elbows back and lower slowly until your shoulders are level with your elbows.', 'Push the bars away to come back up. Keep your shoulders away from your ears.', 'If your shoulder pinches, shorten the range.');
    if (n.includes('shrug')) return S(n.includes('machine') ? 'Set the machine pads under your shoulders and hold the handles.' : n.includes('cable') ? 'Set the cable low, hold a handle in each hand and stand straight.' : `Stand straight holding ${n.includes('barbell') ? 'the barbell in front of your thighs' : n.includes('smith') ? 'the Smith bar in front of your thighs' : 'a dumbbell in each hand at your sides'}.`,
      'Keep your arms straight; don\'t bend your elbows.', 'Lift your shoulders straight up toward your ears.', 'Squeeze your traps for 1 second at the top.', 'Lower slowly. Don\'t roll your shoulders.');
    if (n.includes('handstand')) return S('Face the wall, put your hands on the floor and walk your feet up the wall into a handstand.', 'Hands slightly wider than your shoulders, stomach tight.', 'Bend your elbows and slowly lower your head toward the floor.', 'Push the floor away and straighten back up.');
    if (n.includes('pike')) return S('From a push-up position, lift your hips to make an upside-down V.', 'Hands shoulder-width apart, head down between your hands.', 'Bend your elbows and lower your head toward the floor.', 'Push with your hands to come back up.');
    if (n.includes('pull-apart')) return S('Hold the band with both hands, shoulder-width apart, arms straight in front.', 'Keep your shoulders down and back.', 'Pull the band apart to both sides until it reaches your chest.', 'Squeeze your upper back and return slowly.');
    if (n.includes('external rotation') || n.includes('internal rotation')) { const ext = n.includes('external');
      return S('Set the cable at elbow height and stand beside the machine.', 'Keep your elbow tucked to your body and bent to 90 degrees; you can put a towel between elbow and body.', ext ? 'Rotate your hand outward away from your body, elbow staying in place.' : 'Rotate your hand inward toward your stomach, elbow staying in place.', 'Use a light weight and return slowly. Finish one side, then the other.'); }
    if (n.includes('cuban')) return S('Stand straight with light dumbbells in both hands.', 'Lift your elbows to shoulder height, like an upright row.', 'Keep your elbows there and rotate your hands upward.', 'From there press the dumbbells overhead, then reverse the movement to lower them.');
    if (n.includes('upright row')) return S(`${tool === 'cable handle' ? 'Set the cable low and hold the bar' : tool === 'dumbbell' ? 'Hold a dumbbell in each hand' : 'Hold the barbell'} in front of your thighs.`, 'Lead with your elbows and pull the weight up close to your body.', 'Bring your elbows to shoulder height, no higher.', 'Lower slowly. If your shoulders hurt, widen your grip a little.');
    if (/rear delt|reverse pec/.test(n)) return S(n.includes('pec deck') ? 'Sit on the machine facing the chest pad, handles at shoulder height.' : n.includes('cable') ? 'Set two cables at shoulder height and grab the handles crossed over.' : 'Hold dumbbells and bend forward at the waist, back straight.',
      'Keep a slight bend in your elbows.', 'Open your arms out to the sides and back.', 'Squeeze the muscle at the back of your shoulders and return slowly.');
    if (/lateral raise|y-raise|lu raise/.test(n)) return S(n.includes('machine') ? 'Sit on the machine and set the pads against the outside of your elbows.' : n.includes('seated') ? 'Sit on the edge of a bench with a dumbbell in each hand at your sides.' : n.includes('lean-away') ? 'Hold a pole with one hand and lean your body out a little, a dumbbell in the other hand.' : n.includes('cable') ? `Set the cable low${one ? ', stand beside the machine and with the far hand' : ' and'} grab the handle.` : 'Stand straight with a dumbbell in each hand at your sides.',
      'Elbows slightly bent, chest up.', n.includes('y-raise') ? 'Raise your arms forward and up in a Y shape, all the way overhead.' : n.includes('lu raise') ? 'Raise your arms straight out to the sides all the way overhead.' : 'Raise your arms out to the sides up to shoulder height.',
      'Pause at the top for a moment; don\'t shrug your shoulders.', 'Lower slowly.');
    if (n.includes('front raise')) return S(`${tool === 'plate' ? 'Hold the plate with both hands in front of you' : tool === 'barbell' ? 'Hold the barbell in front of your thighs' : tool === 'cable handle' ? 'Set the cable low and hold the handle' : 'Hold a dumbbell in each hand in front of your thighs'}.`, 'Keep your arms almost straight.', 'Raise the weight in front of you to eye height.', 'Lower slowly; don\'t swing your body to lift it.');
    /* presses */
    const seated = n.includes('seated') || n.includes('machine') || n.includes('z press');
    return S(
      n.includes('z press') ? 'Sit on the floor with your legs straight out in front, barbell in front of your shoulders.' : n.includes('landmine') ? 'Hold the end of the landmine bar near your shoulder with one or both hands, feet shoulder-width apart.' : n.includes('behind-the-neck') ? 'Rest the barbell behind your neck on your upper back, grip slightly wide.' : seated ? `Sit with your back against a bench or seat, the ${tool} at shoulder height.` : `Stand and hold the ${tool}${one ? ' in one hand' : ''} at shoulder height.`,
      n.includes('arnold') ? 'Palms facing you, elbows in front.' : 'Elbows right under the weight, stomach tight.',
      n.includes('push press') ? 'Bend your knees slightly, drive with your legs and push the bar overhead.' : n.includes('arnold') ? 'As you press up, rotate your palms to face forward.' : 'Press the weight straight overhead until your arms are straight.',
      'Don\'t lean your lower back back at the top.', 'Lower slowly back to shoulder height.');
  }
  const ARMS = {
  'Barbell Curl': ['Stand straight and grip the barbell shoulder-width apart, palms facing up.', 'Keep your elbows close to your body and shoulders back.', 'Bend only at the elbows to bring the bar up toward your shoulders; don\'t swing your body.', 'Squeeze your biceps for 1 second at the top.', 'Lower the bar slowly over 2-3 seconds and straighten your arms fully.'],
  'Dumbbell Curl': ['Stand straight with a dumbbell in each hand, palms facing forward.', 'Keep your elbows tucked to your body.', 'Bring the dumbbells up toward your shoulders; don\'t let your elbows move forward.', 'Squeeze your biceps at the top.', 'Lower slowly and straighten your arms fully.'],
  'Hammer Curl': ['Hold the dumbbells with palms facing each other (like holding a hammer).', 'Keep your elbows close to your body.', 'With this grip, bring the dumbbells up to your shoulders.', 'Hold for 1 second at the top.', 'Lower slowly; don\'t swing your body.'],
  'Preacher Curl': ['Sit at the preacher bench and set the seat so your armpits are over the pad.', 'Keep your upper arms fully resting on the pad.', 'Curl the handle up; don\'t lift your arms off the pad.', 'Squeeze your biceps at the top.', 'Lower slowly, but don\'t jerk your elbows at the bottom.'],
  'Cable Curl': ['Set the cable at the lowest point and attach a straight bar.', 'Hold the bar palms up and stand one step back.', 'Keep your elbows close to your body and bring the bar up toward your shoulders.', 'Squeeze at the top.', 'Go back down slowly, keeping tension on the cable.'],
  'EZ Bar Curl': ['Hold the EZ bar on the inner bends (angles), palms up.', 'Stand straight, elbows close to your body.', 'Curl the bar toward your shoulders.', 'Squeeze your biceps at the top.', 'Lower slowly; don\'t swing your body.'],
  'Incline Dumbbell Curl': ['Set the bench to 45-60 degrees and sit with your back against it.', 'Let your arms hang straight down with the dumbbells, palms forward.', 'Curl the dumbbells up without bringing your elbows forward.', 'Squeeze at the top.', 'Lower slowly and feel the biceps stretch at the bottom.'],
  'Seated Dumbbell Curl': ['Sit straight on the edge of a bench, a dumbbell in each hand.', 'Back straight, elbows close to your body.', 'Curl the dumbbells toward your shoulders.', 'Squeeze at the top.', 'Lower slowly; don\'t lean your back backward.'],
  'Concentration Curl': ['Sit on a bench with your legs apart.', 'Take a dumbbell in one hand and rest your elbow on your inner thigh.', 'Curl the dumbbell toward your shoulder; don\'t move your elbow off your thigh.', 'Squeeze for 1 second at the top.', 'Lower slowly. Finish the reps on one arm, then do the other.'],
  'Spider Curl': ['Lie face down on an incline bench, chest at the top edge.', 'Let your arms hang straight down with the dumbbells.', 'Curl the dumbbells up without moving your elbows.', 'Squeeze hard at the top.', 'Lower slowly.'],
  'Preacher Curl (EZ Bar)': ['Sit at the preacher bench, armpits over the pad.', 'Hold the EZ bar on the inner angles.', 'With your upper arms on the pad, curl the bar up.', 'Squeeze at the top.', 'Lower slowly; don\'t jerk as you straighten fully.'],
  'Preacher Curl (Dumbbell)': ['Sit at the preacher bench and rest one upper arm on the pad.', 'Hold the dumbbell palm up.', 'Curl the dumbbell up; don\'t lift your arm off the pad.', 'Squeeze at the top.', 'Lower slowly. Then do the other arm.'],
  'Machine Bicep Curl': ['Set the machine seat so your elbow lines up with the machine\'s pivot point.', 'Rest your upper arms on the pad and grab the handles.', 'Curl the handles up.', 'Squeeze at the top.', 'Go back slowly; don\'t let the weight rest.'],
  'Rope Hammer Curl (Cable)': ['Set the cable at the lowest point and attach a rope.', 'Hold the rope with palms facing each other.', 'Keep your elbows close to your body and bring the rope up toward your shoulders.', 'Squeeze at the top.', 'Go down slowly.'],
  'Bayesian Cable Curl': ['Set the cable low and attach a single handle.', 'Stand with your back to the machine, one step forward, arm pulled back behind you.', 'Keeping your elbow behind your body, curl the handle forward and up.', 'Squeeze at the top.', 'Go back slowly and feel the biceps stretch. Then the other arm.'],
  'Single-arm Cable Curl': ['Set the cable low and attach a single handle.', 'Hold the handle with one hand, palm up.', 'Keep your elbow close to your body and curl the handle toward your shoulder.', 'Squeeze at the top.', 'Lower slowly. Then do the other arm.'],
  'Reverse Curl': ['Hold the EZ bar with palms facing down.', 'Stand straight, elbows close to your body.', 'With this grip, curl the bar toward your shoulders.', 'Hold for 1 second at the top.', 'Lower slowly, keeping your wrists straight.'],
  'Zottman Curl': ['Hold the dumbbells, palms up.', 'Bring the dumbbells up like a normal curl.', 'At the top, rotate your wrists so your palms face down.', 'With this grip, lower slowly.', 'At the bottom, turn your palms up again and do the next rep.'],
  'Drag Curl': ['Hold the barbell palms up with a shoulder-width grip.', 'Let your elbows move back.', 'Pull the bar up, dragging it along your stomach and chest.', 'Squeeze at the top.', 'Lower slowly along the same path.'],
  '21s Bicep Curl': ['Hold the barbell with palms up.', 'First 7 reps: from the bottom only halfway up (elbow at 90 degrees).', 'Next 7 reps: from halfway up to your shoulders.', 'Last 7 reps: the full range from bottom to top.', 'Don\'t rest in between; do them all in one go.'],
  'Cross-body Hammer Curl': ['Hold the dumbbells with palms facing in.', 'Bring one dumbbell up across your body toward the opposite shoulder.', 'Hold for 1 second at the top.', 'Lower slowly.', 'Then do it with the other hand.'],
  'Band Curl': ['Stand on the band with both feet.', 'Hold the handles palms up.', 'Keep your elbows close to your body and curl the handles up.', 'Squeeze at the top.', 'Lower slowly, keeping tension on the band.'],
  'Wide-grip Barbell Curl': ['Hold the barbell wider than your shoulders, palms up.', 'Stand straight, elbows close to your body.', 'Curl the bar toward your shoulders; don\'t swing your body.', 'Squeeze at the top.', 'Lower slowly and straighten your arms.'],
  'Reverse Cable Curl (Zig-zag)': ['Set the cable at the lowest point and attach a zig-zag bar.', 'Hold the bar with palms facing down.', 'Keep your elbows close to your body and curl the bar up.', 'Hold for 1 second at the top.', 'Lower slowly, keeping your wrists straight.'],
  'Tricep Pushdown': ['Set the cable high and attach a straight bar.', 'Hold the bar palms down, elbows tucked to your body.', 'Straighten only your elbows and push the bar down to your thighs.', 'Squeeze your triceps at the bottom.', 'Bring it up slowly, elbows staying in place.'],
  'Tricep Pushdown (Rope)': ['Set the cable high and attach a rope.', 'Hold the rope with palms facing each other, elbows close to your body.', 'Push the rope down and at the bottom spread both ends outward.', 'Squeeze your triceps at the bottom.', 'Bring it up slowly.'],
  'Tricep Pushdown (V-bar)': ['Set the cable high and attach a V-bar.', 'Hold the V-bar, elbows tucked to your body.', 'Push the bar down to your thighs, arms fully straight.', 'Squeeze your triceps at the bottom.', 'Bring it up slowly.'],
  'Reverse-grip Tricep Pushdown': ['Set the cable high and attach a straight bar.', 'Hold the bar with palms facing up.', 'Keep your elbows close to your body and push the bar down.', 'Squeeze your triceps at the bottom.', 'Bring it up slowly.'],
  'Single-arm Tricep Pushdown': ['Set the cable high and attach a single handle.', 'Hold the handle with one hand, elbow close to your body.', 'Push the handle down until your arm is straight.', 'Squeeze at the bottom.', 'Bring it up slowly. Then the other arm.'],
  'Overhead Cable Tricep Extension': ['Set the cable low or in the middle and attach a rope.', 'Stand with your back to the machine, rope behind your head, elbows up.', 'Without moving your elbows, straighten your arms forward and up.', 'Squeeze your triceps at the top.', 'Bring it back behind your head slowly.'],
  'Overhead Tricep Extension': ['Hold one dumbbell with both hands and lift it overhead.', 'Keep your elbows pointing up and close to your ears.', 'Slowly lower the dumbbell behind your head.', 'Without moving your elbows, push the dumbbell back up.', 'Squeeze your triceps at the top.'],
  'One-arm Overhead Tricep Extension': ['Sit or stand and lift a dumbbell overhead in one hand.', 'Keep your elbow pointing up and close to your head; you can support it with your other hand.', 'Slowly lower the dumbbell behind your head.', 'Without moving your elbow, straighten your arm again.', 'Finish the reps on one arm, then do the other.'],
  'Skull Crusher': ['Lie on a flat bench and hold the barbell above your chest with straight arms.', 'Tilt your arms slightly toward your head.', 'Bending only at the elbows, slowly lower the bar toward your forehead.', 'Keeping your elbows in, push the bar back up.', 'Squeeze your triceps at the top.'],
  'EZ Bar Skull Crusher': ['Lie on a flat bench and hold the EZ bar on the inner angles.', 'Hold the bar above your chest with straight arms.', 'Bend your elbows and slowly lower the bar toward your forehead.', 'Push back up; don\'t flare your elbows out.', 'Squeeze your triceps at the top.'],
  'Dumbbell Skull Crusher': ['Lie on a flat bench with a dumbbell in each hand, palms facing each other.', 'Hold the dumbbells above your chest with straight arms.', 'Bend your elbows and lower the dumbbells to beside your ears.', 'Push back up.', 'Squeeze your triceps at the top.'],
  'Close-grip Bench Press': ['Lie on a flat bench and grip the barbell shoulder-width or slightly narrower.', 'Slowly bring the bar down to your lower chest.', 'Keep your elbows close to your body; don\'t flare them out.', 'Push the bar back up.', 'Straighten your arms at the top and squeeze your triceps.'],
  'JM Press': ['Lie on a flat bench and hold the barbell with a close grip.', 'With your elbows pointing forward, lower the bar toward your upper throat.', 'At the bottom, both the bar and your elbows stay slightly bent.', 'Push the bar back up with your triceps.', 'Straighten your arms at the top.'],
  'French Press': ['Sit on a bench and lift the EZ bar overhead with a close grip.', 'Elbows pointing up, close to your ears.', 'Slowly lower the bar behind your head.', 'Without moving your elbows, push it back up.', 'Squeeze your triceps at the top.'],
  'Tricep Kickback (Dumbbell)': ['Rest one knee and one hand on a bench, back straight.', 'Dumbbell in the other hand, upper arm level with your body and pointing back.', 'Without moving your elbow, straighten your arm back.', 'Squeeze your triceps at the back.', 'Bring it back slowly. Then the other arm.'],
  'Tricep Kickback (Cable)': ['Set the cable low and hold it with a single handle or without one.', 'Bend forward at the waist, upper arm level with your body.', 'Without moving your elbow, straighten your arm back.', 'Squeeze at the back.', 'Bring it back slowly. Then the other arm.'],
  'Seated Dip Machine': ['Sit straight on the machine; set the seat so the handles are near your shoulders.', 'Hold the handles, elbows pointing back.', 'Push the handles down until your arms are straight.', 'Squeeze your triceps at the bottom.', 'Go back up slowly.'],
  'Machine Tricep Extension': ['Set the seat so your elbow lines up with the machine\'s pivot point.', 'Rest your upper arms on the pad and grab the handles.', 'Push the handles and straighten your arms.', 'Squeeze your triceps.', 'Go back slowly.'],
  'Treadmill Walk (minutes)': ['Step on the treadmill and raise the speed slowly to about 4 to 6 km/h.', 'Stand tall, look ahead, shoulders relaxed.', 'Take normal steps, landing on the heel and rolling to the toes, and let your arms swing.', 'Don\'t hold the handles while walking; touch them lightly only for balance.', 'For the last 1 to 2 minutes, lower the speed and walk slowly to cool down.'],
  'Slow Walk (minutes)': ['Walk at an easy, slow pace, slow enough that you can talk comfortably.', 'Stand tall, look ahead, shoulders relaxed.', 'Take short, comfortable steps, landing on the heel and rolling to the toes.', 'Let your arms swing naturally.', 'Keep your breathing easy; if you get tired, slow down even more.'],
  'Spider Curl (Barbell)': ['Lie face down on an incline bench, chest at the top edge.', 'Hold the barbell with a shoulder-width, palms-up grip, arms hanging straight down.', 'Curl the bar toward your shoulders without moving your elbows.', 'Squeeze your biceps at the top.', 'Lower slowly and with control; do not swing.'],
  'Overhead Cable Tricep Extension (Hammer Grip)': ['Set the cable low and attach a V-bar or two handles so your palms face each other (hammer grip).', 'Stand with your back to the machine, one foot forward, handles behind your head.', 'Keep your elbows up and close to your head; the upper arms should not move.', 'Straighten your arms to press the handles overhead and squeeze your triceps.', 'Lower slowly back behind your head.'],
  'Close-Grip Pull-up': ['Grip the pull-up bar narrower than your shoulders, palms facing away.', 'Hang with straight arms, shoulders down and core tight.', 'Keeping your elbows close to your body, pull yourself up until your chin is over the bar.', 'Squeeze your biceps and lats at the top.', 'Lower slowly and with control; do not swing.'],
  'Tricep Dip': ['Grip the parallel bars and lift your body up, arms straight.', 'Keep your body upright; don\'t lean too far forward.', 'Bend your elbows and go down slowly until they reach 90 degrees.', 'Straighten your arms and push back up.', 'Squeeze your triceps at the top.'],
  'Bench Dip': ['Rest your hands on the edge of a bench, fingers pointing forward.', 'Legs straight out in front or knees bent, hips in front of the bench.', 'Bend your elbows and slowly lower your body.', 'Straighten your arms and come back up.', 'Keep your shoulders away from your ears.'],
  'Bench Dip (Weighted)': ['Rest your hands on one bench behind you and put your legs straight on another bench.', 'Have someone place a plate on your thighs.', 'Bend your elbows and slowly lower your body.', 'Straighten your arms and come back up.', 'Keep the plate steady on your thighs and take it off slowly after the set.'],
  'Band Tricep Pushdown': ['Tie the band to something solid up high.', 'Hold the band, elbows close to your body.', 'Pull the band down until your arms are straight.', 'Squeeze at the bottom.', 'Go back up slowly.'],
  'Wrist Curl': ['Sit on a bench with your forearms resting on your thighs, palms up.', 'Dumbbell in hand, wrists hanging past your knees.', 'Let your wrists bend down.', 'Using only your wrists, curl the dumbbell up.', 'Lower it back slowly.'],
  'Reverse Wrist Curl': ['Sit on a bench with your forearms resting on your thighs, palms down.', 'Dumbbell in hand, wrists hanging past your knees.', 'Using only your wrists, lift the dumbbell up.', 'Hold for 1 second at the top.', 'Lower slowly.'],
  'Barbell Wrist Curl': ['Sit on a bench, forearms on your thighs, palms up, holding a barbell.', 'Wrists hanging past your knees.', 'Let your wrists bend down.', 'Using only your wrists, curl the bar up.', 'Lower it back slowly.'],
  'Machine Wrist Curl': ['Sit on the machine with your forearms on the pad, palms up.', 'Hold the handle, wrists past the edge of the pad.', 'Let your wrists bend down.', 'Using only your wrists, curl the handle up.', 'Lower it back slowly.'],
  'Machine Reverse Wrist Curl': ['Sit on the machine with your forearms on the pad, palms down.', 'Hold the handle, wrists past the edge of the pad.', 'Using only your wrists, lift the handle up.', 'Hold for 1 second at the top.', 'Lower slowly.'],
  'Plate Pinch (seconds)': ['Put two plates together with the smooth sides facing out.', 'Pinch the plates with your fingers and thumb.', 'Lift the plates and stand straight, arms down.', 'Hold as long as you can.', 'Log the time. Be careful the plates don\'t fall on your feet.'],
  'Dead Hang (seconds)': ['Grip the pull-up bar shoulder-width apart.', 'Lift your feet off the floor and hang straight.', 'Keep your shoulders slightly active; don\'t swing your body.', 'Hang as long as you can.', 'Log the time and come down slowly.']
  };
  window.exStepsEn = ex0 => { if (ex0 && Array.isArray(ex0.steps) && ex0.steps.length) return ex0.steps.map(String); const ex = ex0 && ex0.imgName ? { ...ex0, name: ex0.imgName } : ex0; try { const r = ex.muscle === 'Chest' ? chest(ex) : ex.muscle === 'Back' ? back(ex) : ex.muscle === 'Legs' ? legs(ex) : ex.muscle === 'Shoulders' ? shoulders(ex) : ARMS[ex.name] || null; return r && r.map(cap); } catch (e) { return null; } };
})();
