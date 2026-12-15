/* Arc Log: short "how to" steps (Hinglish) for each exercise pattern.
   Chest and Back are covered now; other muscle groups get their steps as their pictures arrive. */
(() => {
  const S = (...a) => a;
  const press = (where, what) => S(
    `${where} par let jao. Pair zameen par jame rahein, aur kandhe peeche dabakar chest thodi upar rakho.`,
    `${what} ko kandhon se thoda chauda pakdo. Kalaiyan seedhi rakho.`,
    `Saans lete hue ${what} ko dheere-dheere chest ke beech tak neeche lao. Kohniyan body se lagbhag 45 degree par rahein.`,
    'Chest ko tight rakhte hue saans chhodo aur wazan ko upar seedha dhakelo, jab tak haath seedhe na ho jaayein.',
    'Upar ek pal ruko, phir agla rep. Kamar bench se na uthne do.');
  const fly = where => S(
    `${where} par let jao, dono haath me dumbbell chest ke upar, hatheliyan ek doosre ki taraf.`,
    'Kohniyan halki si mudi rakho. Ye mod poore rep me nahi badalna.',
    'Saans lete hue haathon ko arc me bahar aur neeche khulne do, jab tak chest me achha khichav na lage.',
    'Chest ko daba kar usi arc me dumbbells wapas upar lao, jaise kisi bade ped ko gale laga rahe ho.',
    'Bahut neeche mat jao. Kandhon me dard lage to range chhoti karo.');
  const cable = dir => S(
    'Dono pulley ko ' + (dir === 'low' ? 'sabse neeche' : dir === 'high' ? 'sabse upar' : 'kandhe ki oonchai par') + ' set karo aur handle pakdo.',
    'Beech me khade hokar ek kadam aage lo. Ek pair thoda aage, body thodi aage jhuki.',
    'Kohniyan halki mudi rakho aur haathon ko arc me ' + (dir === 'low' ? 'neeche se upar chest ki oonchai tak' : dir === 'high' ? 'upar se neeche kamar ke saamne' : 'chest ke saamne') + ' le aao.',
    'Haath milne par chest ko 1 second daba kar rakho.',
    'Dheere se, control ke saath, haathon ko wapas khulne do.');
  const pushup = extra => S(
    'Haath kandhon ke neeche zameen par rakho, pair peeche seedhe. Sir se aedi tak body ek seedhi line me.',
    ...(extra ? [extra] : []),
    'Pet aur hips tight rakho, kamar na latke.',
    'Kohniyan mod kar chest ko zameen ke paas tak neeche lao.',
    'Haathon se zameen ko dhakel kar wapas upar aao.');
  const dip = extra => S(
    'Bars ' + (extra === 'ring' ? '(rings)' : '') + ' ko pakad kar haath seedhe karke body upar uthao.',
    ...(extra === 'weighted' ? ['Dip belt se plate ya dumbbell latka lo.'] : []),
    'Body ko thoda aage jhukao, taaki zor chest par aaye.',
    'Kohniyan mod kar dheere neeche jao, jab tak kandhe kohni ki oonchai ke paas na aa jaayein.',
    'Haathon se dhakel kar wapas upar aao. Kandhe kaan se door rakho.');
  const machine = angle => S(
    'Seat ki oonchai aisi set karo ki handle chest ke beech ke saamne aayein.',
    'Peeth pad se lagi rahe, pair zameen par.',
    `Handle pakad kar saans chhodte hue ${angle} dhakelo jab tak haath lagbhag seedhe na ho jaayein.`,
    'Upar chest ko daba kar ek pal ruko.',
    'Saans lete hue wazan ko dheere wapas aane do, stack ko tapakne mat do.');

  function chest(ex) {
    const n = ex.name.toLowerCase();
    const where = n.includes('incline') ? 'Incline bench (lagbhag 30°)' : n.includes('decline') ? 'Decline bench (sir neeche)' : n.includes('floor press') ? 'Zameen' : 'Flat bench';
    const what = n.includes('dumbbell') ? 'dumbbells' : n.includes('smith') ? 'Smith machine ki bar' : 'barbell';
    if (n.includes('pec deck') || n === 'machine fly') return S('Seat set karo taaki pads chest ki oonchai par hon.', 'Peeth pad se lagakar baitho, haath ya kohniyan pads par.', 'Saans chhodte hue pads ko chest ke saamne milao.', 'Beech me chest ko 1 second daba kar rakho.', 'Dheere se pads ko wapas khulne do, jab tak chest me khichav na lage.');
    if (n.includes('single-arm cable')) return S('Ek pulley ko kandhe ki oonchai par set karo aur ek haath se handle pakdo.', 'Machine ki taraf side karke khade ho, pair mazboot.', 'Kohni halki mudi rakhkar haath ko arc me chest ke beech tak lao.', 'Wahan chest ko daba kar ruko.', 'Dheere wapas jao. Saare reps ke baad doosra haath.');
    if (n.includes('cable') || n.includes('crossover')) return cable(n.includes('low to high') || n.includes('incline') ? 'low' : n.includes('high to low') ? 'high' : 'mid');
    if (n.includes('push-up')) return pushup(n.includes('incline') ? 'Haath kisi box ya bench par rakho, pair zameen par.' : n.includes('decline') ? 'Pair kisi box ya bench par rakho, haath zameen par.' : n.includes('knee') ? 'Ghutne zameen par tikao, ghutnon se sir tak body seedhi.' : n.includes('diamond') ? 'Dono haath chest ke neeche paas rakho, ungliyon se diamond shape bane.' : n.includes('wide') ? 'Haath kandhon se kaafi chaude rakho.' : n.includes('weighted') ? 'Kisi se upper back par plate rakhwa lo.' : n.includes('plyo') ? 'Upar aate waqt itni zor se dhakelo ki haath zameen se uth jaayein, phir naram landing karo.' : '');
    if (n.includes('dip')) return dip(n.includes('ring') ? 'ring' : n.includes('weighted') ? 'weighted' : '');
    if (n.includes('pullover')) return S('Flat bench par aadhe-aadhe (cross) let jao, sirf upper back bench par.', 'Ek dumbbell dono haathon se chest ke upar pakdo, kohniyan halki mudi.', 'Saans lete hue dumbbell ko sir ke peeche arc me neeche le jao.', 'Chest aur lats me khichav mehsoos karo.', 'Saans chhodte hue usi arc me wapas chest ke upar lao.');
    if (n.includes('fly')) return fly(where);
    if (n.includes('squeeze')) return S('Flat bench par let jao, dono dumbbells chest ke upar ek doosre se chipka kar pakdo.', 'Poore rep me dumbbells ko aapas me zor se dabaye rakho.', 'Dheere se chest tak neeche lao.', 'Dabaye rakhte hue upar dhakelo.', 'Upar chest ko aur zor se squeeze karo.');
    if (n.includes('svend')) return S('Do chhoti plates ko hatheliyon ke beech chest ke saamne dabakar pakdo.', 'Seedhe khade ho, pet tight.', 'Plates ko dabaye rakhte hue haath seedhe aage dhakelo.', 'Aage ek pal ruko aur chest ko squeeze karo.', 'Dheere se wapas chest ke paas lao.');
    if (n.includes('landmine')) return S('Barbell ka ek sira landmine (ya kone) me fix karo, doosra sira kandhe ke paas pakdo.', 'Pair kandhe jitne khule, body thodi aage jhuki.', 'Bar ko aage aur upar dhakelo jab tak haath seedha na ho.', 'Upar chest ko daba kar ruko.', 'Dheere se wapas kandhe tak lao.');
    if (n.includes('band')) return S('Band ko peeche kisi mazboot cheez se chest ki oonchai par baandho.', 'Handle pakad kar ek kadam aage lo taaki band me tension aa jaye.', 'Haathon ko chest se seedha aage dhakelo.', 'Aage chest ko squeeze karo.', 'Dheere se wapas lao, band ko jhatke se mat chhodo.');
    if (ex.equip === 'Machine') return machine(n.includes('incline') ? 'aage aur upar' : n.includes('decline') ? 'aage aur neeche' : 'aage');
    return press(where, what);
  }

  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

  function back(ex) {
    const n = ex.name.toLowerCase();
    if (n.includes('pull-up') || n.includes('chin-up')) return S(
      n.includes('assisted') ? 'Machine par wazan set karo (jitna zyada, utni madad) aur ghutne pad par rakho.' : 'Bar ko ' + (n.includes('chin') || n.includes('reverse') ? 'hatheliyan apni taraf karke' : n.includes('neutral') ? 'hatheliyan aamne-saamne karke' : n.includes('wide') ? 'kandhon se kaafi chauda' : 'kandhon se thoda chauda') + ' pakdo.',
      ...(n.includes('weighted') ? ['Dip belt se plate latka lo.'] : []),
      'Seedhe latko, kandhe kaan se door neeche khincho aur pet tight rakho.',
      'Kohniyan neeche aur peeche khinchte hue body ko tab tak upar lao jab tak thodi bar ke upar na aa jaye.',
      'Dheere-dheere neeche jao jab tak haath lagbhag seedhe na ho jaayein. Jhoolna nahi.');
    if (n.includes('pulldown') && !n.includes('straight')) return S(
      n.includes('band') ? 'Band ko upar kisi mazboot jagah baandho aur ghutno ke bal baith jao.' : 'Seat aur thigh pad set karo taaki baithne par pair hile nahi.',
      'Bar ya handle ko ' + (n.includes('reverse') ? 'hatheliyan apni taraf karke' : n.includes('close') ? 'V-handle se paas' : n.includes('single') ? 'ek haath se' : 'kandhon se chauda') + ' pakdo.',
      'Seena thoda upar, body halki si peeche jhuki.',
      'Kohniyan neeche aur peeche laate hue bar ko upper chest tak khincho.',
      'Lats ko daba kar ruko, phir haath dheere upar seedhe hone do.');
    if (n.includes('straight-arm') || n.includes('pullover')) return S('Cable ko sabse upar set karo, ' + (n.includes('rope') ? 'rope' : 'seedhi bar') + ' pakdo.', 'Ek kadam peeche lo, kamar se thoda jhuko, haath lagbhag seedhe.', 'Haath seedhe rakhte hue bar ko jaangh tak neeche arc me khincho.', 'Neeche lats ko squeeze karo.', 'Dheere wapas upar le jao.');
    if (n.includes('deadlift') || n.includes('rack pull') || n.includes('good morning')) return n.includes('good morning') ? S('Barbell ko upper back par rakho, pair kandhe jitne khule.', 'Ghutne halke mude, peeth seedhi.', 'Hips peeche dhakelte hue kamar se aage jhuko jab tak hamstring me khichav na lage.', 'Peeth seedhi rakhte hue hips aage la kar wapas khade ho jao.', 'Halka wazan rakho, ye form ki exercise hai.') : S(
      n.includes('trap bar') ? 'Trap bar ke beech khade ho jao, handle bagal me.' : n.includes('dumbbell') ? 'Dono dumbbell pairon ke saamne zameen par rakho.' : n.includes('rack') ? 'Rack ke pins ghutne ke paas set karo aur bar ke saamne khade ho.' : n.includes('deficit') ? 'Ek chhote platform par khade ho jao, bar pairon ke beech ke upar.' : 'Bar ke saamne khade ho jao, bar pairon ke beech ke upar.' + (n.includes('sumo') ? ' Pair kaafi chaude, panje bahar.' : ''),
      'Hips peeche le jao aur bar pakdo. Peeth seedhi, seena upar, kandhe bar ke thoda aage.',
      'Pairon se zameen ko dhakelo aur bar ko pairon se chipka kar upar uthao.',
      'Upar seedhe khade ho kar hips aage lao. Kamar peeche mat jhukao.',
      'Hips peeche le jaate hue usi raste se bar ko wapas neeche rakho.');
    if (n.includes('extension') || n.includes('superman') || n.includes('hyper')) return n.includes('superman') ? S('Mat par pet ke bal let jao, haath aage seedhe.', 'Haath, seena aur pair ek saath zameen se uthao.', 'Upar 2 second ruko, lower back ko squeeze karo.', 'Dheere wapas neeche aao.') : S(
      n.includes('reverse') ? 'Machine par pet ke bal let jao, hips kinare par, pair neeche latke.' : 'Bench par pair fasa lo, hips pad ke upar.' + (n.includes('weighted') ? ' Plate chest se laga kar pakdo.' : ''),
      n.includes('reverse') ? 'Pairon ko seedha rakhte hue peeche upar uthao jab tak body ek line me na aa jaye.' : 'Kamar se neeche jhuko, peeth seedhi rakho.',
      n.includes('reverse') ? 'Upar glutes aur lower back ko squeeze karo.' : 'Lower back aur glutes se upar uthao jab tak body ek seedhi line me na aa jaye.',
      'Zyada peeche mat jhuko. Dheere wapas jao.');
    if (n.includes('face pull')) return S('Cable ko chehre ki oonchai par set karo, rope dono haath se pakdo.', 'Ek kadam peeche, haath seedhe aage.', 'Rope ko chehre ki taraf khincho, haath kaan ke bagal me alag-alag.', 'Kandhe ke peeche ka hissa squeeze karo.', 'Dheere wapas jao.');
    return S(
      n.includes('seated') || n.includes('machine') || n.includes('hammer') || n.includes('single-arm cable') ? 'Seat par baitho, chest pad se lagao ya pair platform par jamao.' : n.includes('inverted') ? 'Bar ke neeche let kar bar pakdo, body seedhi line me.' : n.includes('renegade') ? 'Do dumbbells par plank position me aa jao.' : n.includes('one-arm') || n.includes('meadows') ? 'Ek haath aur ek ghutna bench par, doosre haath me wazan.' : n.includes('chest-supported') || n.includes('seal') ? 'Bench par pet ke bal let jao, haath neeche latke.' : n.includes('band') ? 'Zameen par baitho, band pairon me fasa kar handle pakdo.' : 'Kamar se aage jhuko, peeth seedhi, ghutne halke mude.',
      'Kandhe neeche aur peeche, pet tight.',
      'Kohniyan peeche khinchte hue wazan ko pet ya kamar ki taraf lao.',
      'Peeche shoulder blades ko aapas me daba kar 1 second ruko.',
      'Dheere se haath wapas seedhe karo. Jhatka mat do.');
  }
  window.exSteps = ex => { try { const r = ex.muscle === 'Chest' ? chest(ex) : ex.muscle === 'Back' ? back(ex) : null; return r && r.map(cap); } catch (e) { return null; } };
})();
