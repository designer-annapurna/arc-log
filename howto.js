/* Arc Log: short "how to" steps (Hinglish) for each exercise pattern.
   Chest exercises are covered now; other muscle groups get their steps as their pictures arrive. */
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
  window.exSteps = ex => { try { const r = ex.muscle === 'Chest' ? chest(ex) : null; return r && r.map(cap); } catch (e) { return null; } };
})();
