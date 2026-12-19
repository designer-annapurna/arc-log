/* Arc Log: short "how to" steps (Hinglish) for each exercise pattern.
   Chest, Back and Legs are covered now; other muscle groups get their steps as their pictures arrive. */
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
    if (ex.name === 'Shoulder Blade Squeeze') return ['Seedhe khade ho ya baitho, haath side me, kandhe dheele.', 'Chest thoda bahar, gardan seedhi.', 'Dono shoulder blades ko peeche aur neeche ki taraf khincho, jaise unke beech ek pencil dabani ho.', '3 se 5 second daba ke rakho.', 'Dheere chhodo aur repeat karo. Kandhe kaan ki taraf upar mat uthao.'];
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

  /* ---------- Legs ---------- */
  function legs(ex) {
    if (ex.name === 'Quad Stretch (seconds)') return ['Seedhe khade ho jao, balance ke liye deewar ya kursi pakad lo.', 'Ek ghutna modo aur usi taraf ke haath se edi ko hips ki taraf khincho.', 'Dono ghutne paas-paas rakho, mude hue pair ka ghutna neeche ki taraf.', 'Jaangh ke aage halka khinchav mehsoos karo aur 20-30 second ruko, dard nahi hona chahiye.', 'Dheere chhodo aur doosre pair se repeat karo.'];
    if (ex.name === 'Hamstring Stretch (seconds)') return ['Ek pair aage rakho, edi zameen pe aur panja upar, ghutna seedha.', 'Peechhe wala ghutna halka modo aur haath jaangh pe rakho.', 'Peeth seedhi rakhte hue kamar se aage jhuko, jab tak jaangh ke peeche khinchav mehsoos na ho.', '20-30 second ruko, jhatke se mat khincho.', 'Dheere seedhe ho jao aur doosre pair se repeat karo.'];
    if (ex.name === 'Calf Stretch (seconds)') return ['Deewar ke saamne khade ho jao aur dono haath deewar pe rakho.', 'Ek pair peeche le jao, ghutna seedha aur edi zameen pe dabi hui.', 'Aage wala ghutna modo aur body ko deewar ki taraf jhukao.', 'Peechhe wale pair ki pindli me khinchav mehsoos karo aur 20-30 second ruko.', 'Dheere chhodo aur doosre pair se repeat karo.'];
    if (ex.name === 'Sit-to-Stand (Bench)') return ['Bench ke aage wale hisse pe baitho, pair zameen pe flat aur hip jitne khule, ghutno se thode peeche.', 'Haath chest pe cross karo ya seedhe aage rakho.', 'Chest thoda aage jhukao aur poore pair se zor lagake seedhe khade ho jao.', 'Upar glutes tight karo, phir dheere-dheere control me wapas baitho, bench ko halka sa chhoo ke.', 'Bench pe dhamm se mat giro aur haathon ka sahara mat lo. Aasaan karna ho to oonchi bench lo, mushkil karna ho to dumbbell pakdo.'];
    const n = ex.name.toLowerCase(), one = n.includes('single-leg') || n.includes('pistol');
    const load = n.includes('smith') ? 'Smith machine ki bar' : n.includes('dumbbell') ? 'dumbbell' : n.includes('kettlebell') ? 'kettlebell' : n.includes('barbell') ? 'barbell' : '';
    if (n.includes('tibialis')) return S('Deewar se peeth lagakar khade ho jao, pair deewar se ek-do kadam aage.', 'Edi zameen par rakho aur panjon ko jitna ho sake upar khincho.', 'Upar 1 second ruko, pindli ke aage ki muscle ko mehsoos karo.', 'Panje dheere neeche lao, zameen ko halka chhu kar agla rep.');
    if (n.includes('wall sit')) return S('Deewar se peeth chipka kar khade ho jao, pair deewar se thoda aage.', 'Peeth ko deewar par sarkate hue neeche baitho jab tak thighs zameen ke barabar na ho jaayein.', 'Ghutne takhnon ke theek upar rakho, 90 degree.', 'Haath ghutno par mat tikao. Saans chalti rakho aur time poora hone tak ruko.');
    if (n.includes('calf')) return S(
      n.includes('seated') ? 'Machine par baitho, pad ghutno ke upar tight karo, panje platform ke kinare par.' : n.includes('donkey') ? 'Machine ya bench par kamar se aage jhuko, panje step ke kinare par.' : n.includes('leg press') ? 'Leg press par baitho, sirf panje platform ke neeche wale kinare par rakho, ghutne lagbhag seedhe.' : n.includes('smith') ? 'Smith machine ki bar kandhon par rakho aur panje ek step ya plate ke kinare par jamao.' : `Step ke kinare par ${one ? 'ek pair ke' : ''} panje rakho${n.includes('machine') ? ', kandhe machine ke pad ke neeche' : ''}, edi hawa me.`,
      'Edi ko dheere neeche jaane do jab tak pindli me achha khichav na lage.',
      n.includes('leg press') ? 'Panjon se platform ko door dhakelo, jaise panjon ke bal khade ho rahe ho.' : 'Panjon ke bal jitna ho sake upar utho.',
      'Upar 1-2 second ruko aur pindli ko squeeze karo.', 'Dheere neeche lao. Uchhal kar rep mat karo.');
    if (n.includes('leg extension')) return S('Machine par baitho, peeth pad se lagao, ghutne seat ke kinare par.', `Pair ka pad takhne ke theek upar set karo${one ? ', ek pair se karo' : ''}.`, 'Handle pakad kar pair ko upar seedha karo jab tak ghutna lagbhag seedha na ho jaye.', 'Upar quads ko 1 second squeeze karo.', 'Dheere neeche lao, wazan ko dhadaam se girne mat do.');
    if (n.includes('nordic')) return S('Ghutno ke bal mat par baitho, kisi se ya kisi pad ke neeche edi fasa lo.', 'Body ko ghutne se sir tak ek seedhi line me rakho.', 'Hamstrings se rokte hue jitna dheere ho sake aage girte jao.', 'Neeche haathon se zameen pakdo aur halka dhakka dekar wapas upar aao.');
    if (n.includes('glute ham')) return S('GHR machine me pair fasa lo, ghutne pad ke theek peeche.', 'Body seedhi rakhte hue kamar se aage neeche jao.', 'Hamstrings aur glutes se body ko wapas upar khincho.', 'Upar ghutne mod kar body ko seedha karo, phir dheere wapas jao.');
    if (n.includes('leg curl')) return S(
      n.includes('lying') ? 'Machine par pet ke bal let jao, ghutne bench ke kinare se thode bahar.' : n.includes('seated') ? 'Machine par baitho, thigh pad ghutno ke upar tight karo.' : 'Machine ke saamne khade ho, ek pair ki edi ke peeche pad set karo.',
      'Pad takhne ke theek upar ho, handle pakad lo.',
      'Edi ko hips ki taraf mod kar wazan ko upar khincho.', 'Hamstrings ko 1 second squeeze karo.', 'Dheere wapas seedha karo, hips uthne mat do.');
    if (n.includes('leg press')) return S(
      n.includes('horizontal') ? 'Seat par baitho aur pair platform par kandhe jitne khule rakho.' : 'Seat par peeth aur hips poori tarah lagao, pair platform par kandhe jitne khule.',
      one ? 'Ek pair platform ke beech me rakho, doosra zameen ya side par.' : 'Safety handle hatao aur pair se wazan sambhalo.',
      'Ghutne mod kar platform ko neeche aane do jab tak ghutne lagbhag 90 degree na ho jaayein.',
      'Edi se dhakelte hue platform ko upar le jao.', 'Upar ghutne poore lock mat karo. Kamar seat se uthne mat do.');
    if (/hack|pendulum|v-squat|belt squat/.test(n)) return S(
      n.includes('belt') ? 'Belt kamar par baandho aur platform par pair kandhe jitne khule rakho.' : `Machine me ${n.includes('reverse') ? 'chest pad ki taraf munh karke' : 'peeth pad se laga kar'} khade ho, kandhe pad ke neeche.`,
      'Pair platform par thode aage aur kandhe jitne khule rakho.', 'Ghutne aur hips mod kar dheere neeche jao, ghutne panjon ki disha me.',
      'Jitna aaram se neeche ja sako jao, peeth pad se chipki rahe.', 'Edi aur poore pair se dhakelte hue wapas upar aao.');
    if (n.includes('sissy')) return S('Kisi cheez ko halka pakad kar panjon ke bal khade ho jao.', 'Ghutne aage le jaate hue body ko peeche jhukao, ghutne se sir tak seedhi line.', 'Jitna aaram se ho sake neeche jao, quads me khichav mehsoos karo.', 'Quads se wapas upar aao, hips aage rakho.');
    if (n.includes('pistol')) return S('Ek pair par khade ho jao, doosra pair seedha aage hawa me.', 'Haath aage rakho balance ke liye.', 'Ek pair par dheere poori tarah neeche baitho, edi zameen se na uthe.', 'Edi se dhakelte hue wapas upar khade ho jao.');
    if (n.includes('box jump')) return S('Box ke saamne kandhe jitne pair khole khade ho jao.', 'Haath peeche jhulao aur hips thode neeche lao.', 'Haath aage jhulate hue dono pairon se box par kood jao.', 'Box par naram ghutno ke saath utro aur seedhe khade ho jao.', 'Utar kar neeche aao, kood kar nahi.');
    if (n.includes('step-up')) return S(`Bench ya box ke saamne khade ho${load ? ', haath me ' + load : ''}.`, 'Ek pair poora box par rakho.', 'Upar wale pair ki edi se dhakel kar box par khade ho jao.', 'Dheere usi pair se control karte hue neeche aao.', 'Ek side ke saare reps karo, phir doosra pair.');
    if (n.includes('split squat')) return S(
      n.includes('bulgarian') ? 'Bench se do kadam aage khade ho, peeche wale pair ka panja bench par rakho.' : n.includes('smith') ? 'Smith bar kandhon par rakho aur ek pair aage, ek peeche lambe kadam me khade ho.' : 'Ek pair aage, ek peeche lambe kadam me khade ho jao.',
      load && !n.includes('smith') ? `Dono haath me ${load} latka lo.` : 'Seena upar, pet tight.',
      'Peeche wale ghutne ko seedha neeche zameen ki taraf le jao.', 'Aage wala ghutna panjon ki disha me rahe, edi zameen par.', 'Aage wale pair ki edi se dhakel kar upar aao. Ek side poori karke pair badlo.');
    if (n.includes('lunge')) return S(
      `Seedhe khade ho jao${n.includes('barbell') ? ', barbell kandhon par' : load ? ', haath me ' + load : ', haath kamar par'}.`,
      n.includes('lateral') ? 'Ek pair se side me bada kadam lo.' : n.includes('curtsy') ? 'Ek pair ko doosre pair ke peeche se tirchha le jao.' : n.includes('reverse') ? 'Ek pair se peeche bada kadam lo.' : 'Ek pair se aage bada kadam lo.',
      n.includes('lateral') ? 'Usi ghutne ko mod kar hips peeche baitho, doosra pair seedha rahe.' : 'Dono ghutne mod kar neeche jao jab tak peeche wala ghutna zameen ke paas na aa jaye.',
      n.includes('walking') ? 'Aage wale pair se dhakel kar khade ho aur agla kadam doosre pair se lo.' : 'Kaam wale pair ki edi se dhakel kar wapas shuru wali jagah aao.',
      'Seena upar rakho, ghutna andar ki taraf na girne do.');
    if (n.includes('squat')) {
      const set = n.includes('front') ? 'Barbell kandhon ke aage, gale ke paas rakho, kohniyan upar.' : n.includes('zercher') ? 'Barbell ko kohniyon ke mod me pakdo, chest se lagakar.' : n.includes('overhead') ? 'Barbell ko chauda pakad kar sir ke upar haath seedhe karo.' : n.includes('safety') ? 'Safety bar kandhon par rakho aur handle aage se pakdo.' : n.includes('goblet') ? `${n.includes('kettlebell') ? 'Kettlebell' : 'Dumbbell'} ko chest ke saamne dono haath se pakdo.` : n.includes('dumbbell') ? 'Dono haath me dumbbell bagal me latka lo.' : n.includes('smith') ? 'Smith machine ki bar upper back par rakho, pair thode aage.' : n.includes('bodyweight') || n.includes('jump') ? 'Haath aage ya chest ke saamne rakho.' : 'Barbell ko upper back par rakho aur rack se nikal kar ek-do kadam peeche aao.';
      return S(set, 'Pair kandhe jitne khule, panje thode bahar ki taraf.',
        n.includes('box') ? 'Hips peeche le jaate hue box par halka baith jao, body loose mat karo.' : 'Hips peeche aur neeche le jaate hue baitho, jab tak thighs zameen ke barabar ya usse neeche na ho jaayein.',
        n.includes('pause') ? 'Sabse neeche 2 second ruko, pet tight rakho.' : 'Ghutne panjon ki disha me rahein, peeth seedhi aur seena upar.',
        n.includes('jump') ? 'Poori taakat se upar kood jao aur naram ghutno ke saath utro.' : 'Edi aur poore pair se dhakel kar wapas seedhe khade ho jao.');
    }
    if (n.includes('deadlift')) return S(
      n.includes('dumbbell') ? 'Dono haath me dumbbell pakad kar seedhe khade ho.' : n.includes('single-leg') ? 'Ek haath ya dono haath me wazan lekar ek pair par khade ho.' : 'Barbell ko kandhe jitna chauda pakad kar seedhe khade ho.',
      n.includes('stiff') ? 'Ghutne lagbhag seedhe rakho, bas lock mat karo.' : 'Ghutne halke se mode rakho.',
      n.includes('single-leg') ? 'Hips peeche le jaate hue aage jhuko, doosra pair peeche seedha upar uthe.' : 'Hips peeche dhakelte hue wazan ko pairon ke paas se neeche sarkao.',
      'Peeth seedhi rakho. Hamstrings me achha khichav aane tak hi neeche jao.', 'Glutes daba kar hips aage lao aur seedhe khade ho jao.');
    if (n.includes('pull-through')) return S('Cable ko sabse neeche set karo, rope pairon ke beech se pakdo aur machine se munh mod kar khade ho.', 'Do kadam aage jao, pair kandhe se thode chaude.', 'Hips peeche dhakelo, rope pairon ke beech peeche jaane do.', 'Glutes daba kar hips aage lao aur seedhe khade ho jao.');
    if (n.includes('kickback')) return S(n.includes('machine') ? 'Machine ke pad par chest rakho, ek pair ka panja plate par.' : 'Cable ko neeche set karo, strap takhne par baandho, machine ki taraf munh.', 'Pet tight, kamar seedhi.', 'Pair ko peeche aur upar dhakelo, glute ko squeeze karo.', 'Upar 1 second ruko, phir dheere wapas lao. Ek side poori karke pair badlo.');
    if (n.includes('adduction')) return S('Machine par baitho, pad pairon ke andar ki taraf set karo, pair khule.', 'Peeth seat se lagi rahe.', 'Thighs ko andar dabate hue pad ko aapas me milao.', 'Ek pal ruko aur dheere wapas kholo.');
    if (n.includes('abduction')) return S(n.includes('cable') ? 'Cable ko neeche set karo, strap bahar wale pair ke takhne par, machine bagal me.' : 'Machine par baitho, pad pairon ke bahar ki taraf.', 'Body seedhi aur pet tight rakho.', n.includes('cable') ? 'Pair ko seedha rakhte hue side me bahar uthao.' : 'Thighs ko bahar ki taraf dhakel kar pad kholo.', 'Hips ke side ki muscle ko squeeze karke dheere wapas lao.');
    if (n.includes('lateral walk')) return S('Band ko ghutno ke upar ya takhno par daalo.', 'Pair kandhe jitne khule, ghutne halke mude, hips thode peeche.', 'Ek pair se side me chhota kadam lo, doosra pair peeche-peeche, band dheela na ho.', 'Kuch kadam ek taraf, phir utne hi doosri taraf.');
    if (n.includes('frog')) return S('Peeth ke bal let jao, pairon ke talwe aapas me milao, ghutne bahar.', 'Edi hips ke paas lao.', 'Glutes daba kar hips upar uthao.', 'Upar 1 second ruko aur dheere neeche lao.');
    if (n.includes('bridge') || n.includes('hip thrust')) {
      const thrust = n.includes('thrust');
      return S(
        thrust ? (n.includes('machine') ? 'Machine par upper back pad se lagao, belt hips par.' : 'Upper back ko bench ke kinare se lagakar zameen par baitho.') : 'Peeth ke bal zameen par let jao, ghutne mude, pair zameen par.',
        n.includes('smith') ? 'Smith bar hips ke upar rakho, pad ke saath.' : n.includes('barbell') || (thrust && !n.includes('machine') && !one) ? 'Barbell hips ki haddi ke upar rakho, pad lagakar.' : one ? 'Ek pair zameen par, doosra pair hawa me seedha.' : n.includes('machine') ? 'Handle pakdo aur pair platform par kandhe jitne khule rakho.' : 'Haath body ke bagal me zameen par.',
        'Edi se dhakelte hue hips upar uthao jab tak ghutne se kandhe tak body seedhi line me na aa jaye.',
        'Upar glutes ko 1-2 second zor se squeeze karo. Kamar zyada mat mode.', 'Dheere hips neeche lao aur agla rep.');
    }
    return null;
  }

  /* ---------- Shoulders ---------- */
  function shoulders(ex) {
    const n = ex.name.toLowerCase(), one = n.includes('single-arm');
    const tool = n.includes('kettlebell') ? 'kettlebell' : n.includes('smith') ? 'Smith machine ki bar' : n.includes('machine') ? 'machine ke handle' : n.includes('cable') ? 'cable ka handle' : n.includes('barbell') || /overhead press|push press|z press|behind-the-neck|landmine/.test(n) ? 'barbell' : n.includes('plate') ? 'plate' : n.includes('band') ? 'band' : 'dumbbell';
    if (n.includes('dip')) return S('Parallel bars ko pakad kar haath seedhe karke body upar uthao.', ...(n.includes('weighted') ? ['Dip belt se plate ya dumbbell latka lo.'] : []), 'Body seedhi rakho, aage mat jhuko, taaki zor kandhe aur triceps par aaye.', 'Kohniyan peeche ki taraf mod kar dheere neeche jao, jab tak kandhe kohni ki oonchai tak na aa jaayein.', 'Haathon se bars ko dhakel kar wapas upar aao. Kandhe kaan se door rakho.', 'Kandhe me chubhan ho to range chhoti karo.');
    if (n.includes('shrug')) return S(n.includes('machine') ? 'Machine ke pad kandhon ke neeche set karo aur handle pakdo.' : n.includes('cable') ? 'Cable ko neeche set karo, dono haath me handle pakad kar seedhe khade ho.' : `Seedhe khade ho kar ${n.includes('barbell') ? 'barbell ko jaangh ke saamne' : n.includes('smith') ? 'Smith bar ko jaangh ke saamne' : 'dono haath me dumbbell bagal me'} pakdo.`,
      'Haath seedhe rakho, kohni mat modo.', 'Kandhon ko seedha kaan ki taraf upar uthao.', 'Upar 1 second traps ko squeeze karo.', 'Dheere neeche lao. Kandhe ghumao mat.');
    if (n.includes('handstand')) return S('Deewar ki taraf munh karke haath zameen par rakho aur pair deewar par chadha kar ulte khade ho jao.', 'Haath kandhe se thode chaude, pet tight.', 'Kohni mod kar sir ko dheere zameen ki taraf lao.', 'Haathon se zameen dhakel kar wapas upar seedhe ho jao.');
    if (n.includes('pike')) return S('Push-up position se hips upar utha kar body ko ulta V banao.', 'Haath kandhe jitne khule, sir haathon ke beech neeche.', 'Kohni mod kar sir ko zameen ki taraf le jao.', 'Haathon se dhakel kar wapas upar aao.');
    if (n.includes('pull-apart')) return S('Band ko dono haath se kandhe jitna chauda pakdo, haath seedhe saamne.', 'Kandhe neeche aur peeche rakho.', 'Band ko dono side kheench kar chest tak laao.', 'Upar ki peeth squeeze karo aur dheere wapas lao.');
    if (n.includes('external rotation') || n.includes('internal rotation')) { const ext = n.includes('external');
      return S('Cable ko kohni ki oonchai par set karo aur machine ke bagal me khade ho.', 'Kohni body se chipka kar 90 degree modo, chaho to kohni aur body ke beech towel rakho.', ext ? 'Haath ko body se door bahar ki taraf ghumao, kohni apni jagah rahe.' : 'Haath ko pet ki taraf andar ghumao, kohni apni jagah rahe.', 'Halka weight lo aur dheere wapas lao. Ek side poori karke doosri.'); }
    if (n.includes('cuban')) return S('Dono haath me halke dumbbell lekar seedhe khade ho.', 'Kohni kandhe ki oonchai tak upar uthao, jaise upright row.', 'Kohni wahin rakh kar haath upar ki taraf ghumao.', 'Wahan se dumbbell sir ke upar press karo, phir ulta karte hue neeche lao.');
    if (n.includes('upright row')) return S(`${tool === 'cable ka handle' ? 'Cable ko neeche set karke bar' : tool === 'dumbbell' ? 'Dono haath me dumbbell' : 'Barbell'} ko jaangh ke saamne pakdo.`, 'Kohni aage rakhte hue wazan ko body ke paas se upar khincho.', 'Kohni kandhe ki oonchai tak lao, isse upar nahi.', 'Dheere neeche lao. Kandhe me dard ho to grip thodi chaudi karo.');
    if (/rear delt|reverse pec/.test(n)) return S(n.includes('pec deck') ? 'Machine par chest pad ki taraf munh karke baitho, handle kandhe ki oonchai par.' : n.includes('cable') ? 'Do cable kandhe ki oonchai par set karo, cross karke handle pakdo.' : 'Dumbbell lekar kamar se aage jhuko, peeth seedhi.',
      'Kohni halki mudi rakho.', 'Haathon ko side me bahar khol kar peeche le jao.', 'Kandhe ke peeche wali muscle ko squeeze karo aur dheere wapas lao.');
    if (/lateral raise|y-raise|lu raise/.test(n)) return S(n.includes('machine') ? 'Machine par baitho, pad kohni ke bahar ki taraf set karo.' : n.includes('seated') ? 'Bench ke kinare baitho, dono haath me dumbbell bagal me.' : n.includes('lean-away') ? 'Ek haath se khambha pakad kar body ko thoda bahar jhuka lo, doosre haath me dumbbell.' : n.includes('cable') ? `Cable ko neeche set karke${one ? ' machine ke bagal me khade ho, door wale haath se' : ''} handle pakdo.` : 'Seedhe khade ho kar dono haath me dumbbell bagal me pakdo.',
      'Kohni halki mudi, seena upar.', n.includes('y-raise') ? 'Haath aage-upar Y shape me sir ke upar tak uthao.' : n.includes('lu raise') ? 'Haath side se seedhe sir ke upar tak uthao.' : 'Haath side me kandhe ki oonchai tak uthao.',
      'Upar ek pal ruko, kandhe ko upar mat uchkao.', 'Dheere neeche lao.');
    if (n.includes('front raise')) return S(`${tool === 'plate' ? 'Plate ko dono haath se saamne' : tool === 'barbell' ? 'Barbell ko jaangh ke saamne' : tool === 'cable ka handle' ? 'Cable ko neeche set karke handle' : 'Dono haath me dumbbell jaangh ke saamne'} pakdo.`, 'Haath lagbhag seedhe rakho.', 'Wazan ko saamne aankh ki oonchai tak uthao.', 'Dheere neeche lao, body ko jhula kar mat uthao.');
    /* presses */
    const seated = n.includes('seated') || n.includes('machine') || n.includes('z press');
    return S(
      n.includes('z press') ? 'Zameen par pair seedhe aage karke baitho, barbell kandhon ke saamne.' : n.includes('landmine') ? 'Landmine bar ka sira kandhe ke paas dono ya ek haath se pakdo, pair kandhe jitne khule.' : n.includes('behind-the-neck') ? 'Barbell ko gardan ke peeche upper back par rakho, grip thodi chaudi.' : seated ? `Bench ya seat par peeth sata kar baitho, ${tool} kandhe ki oonchai par.` : `Khade ho kar ${one ? 'ek haath me ' : ''}${tool} kandhe ki oonchai par rakho.`,
      n.includes('arnold') ? 'Hatheli apni taraf ho, kohni saamne.' : 'Kohni wazan ke theek neeche, pet tight.',
      n.includes('push press') ? 'Ghutne halke mod kar jhatke se pairon ki madad lo aur bar ko sir ke upar dhakel do.' : n.includes('arnold') ? 'Upar dhakelte hue hatheli ghuma kar saamne ki taraf karo.' : 'Wazan ko seedha sir ke upar dhakelo jab tak haath seedhe na ho jaayein.',
      'Upar kamar ko peeche mat mode.', 'Dheere kandhe ki oonchai tak wapas lao.');
  }
  const ARMS = {
  'Barbell Curl': ['Seedhe khade ho, barbell ko kandhe jitni chaudi grip se pakdo, hatheliyan upar ki taraf.', 'Kohniyan body ke paas rakho aur kandhe peeche.', 'Sirf kohni mod ke bar ko kandhon ki taraf upar lao, body ko jhulao mat.', 'Upar biceps ko 1 second squeeze karo.', 'Dheere 2-3 second me bar ko neeche le jao, haath poore seedhe karo.'],
  'Dumbbell Curl': ['Dono haath me dumbbell lekar seedhe khade ho, hatheliyan aage ki taraf.', 'Kohniyan body se chipki rakho.', 'Dumbbell ko kandhe ki taraf upar lao, kohni aage mat aane do.', 'Upar biceps squeeze karo.', 'Dheere neeche lao aur haath poore seedhe karo.'],
  'Hammer Curl': ['Dumbbell pakdo, hatheliyan ek doosre ki taraf (jaise hathoda pakadte hain).', 'Kohniyan body ke paas rakho.', 'Isi grip me dumbbell ko kandhe tak upar lao.', 'Upar 1 second ruko.', 'Dheere neeche lao, body ko jhulao mat.'],
  'Preacher Curl': ['Preacher bench par baitho, seat aisi set karo ki baglein pad ke upar ho.', 'Upper arm poora pad par tika rahe.', 'Handle ko upar curl karo, pad se arm mat uthao.', 'Upar biceps squeeze karo.', 'Dheere neeche lao, par neeche kohni ko jhatka mat do.'],
  'Cable Curl': ['Cable ko sabse neeche set karo aur seedhi bar lagao.', 'Bar ko hatheliyan upar karke pakdo, ek kadam peeche khade ho.', 'Kohniyan body ke paas rakh ke bar ko kandhe ki taraf upar lao.', 'Upar squeeze karo.', 'Dheere wapas neeche jao, cable ka tension bana rahe.'],
  'EZ Bar Curl': ['EZ bar ko andar wale mode (angle) par pakdo, hatheliyan upar.', 'Seedhe khade ho, kohniyan body ke paas.', 'Bar ko kandhe ki taraf curl karo.', 'Upar biceps squeeze karo.', 'Dheere neeche lao, body mat jhulao.'],
  'Incline Dumbbell Curl': ['Bench ko 45-60 degree par set karo aur peeth tika ke baitho.', 'Haath dumbbell ke saath seedhe neeche latakne do, hatheliyan aage.', 'Kohni ko aage laye bina dumbbell ko upar curl karo.', 'Upar squeeze karo.', 'Dheere neeche lao, neeche biceps ka stretch mehsoos karo.'],
  'Seated Dumbbell Curl': ['Bench ke kinare seedhe baitho, dono haath me dumbbell.', 'Peeth seedhi, kohniyan body ke paas.', 'Dumbbell ko kandhe ki taraf curl karo.', 'Upar squeeze karo.', 'Dheere neeche lao, peeth ko peeche mat jhukao.'],
  'Concentration Curl': ['Bench par baitho, pair khule rakho.', 'Ek haath me dumbbell lo aur kohni ko andar wali jaangh par tikao.', 'Dumbbell ko kandhe ki taraf curl karo, kohni jaangh se mat hatao.', 'Upar 1 second squeeze karo.', 'Dheere neeche lao. Ek haath ke reps poore karke doosra haath karo.'],
  'Spider Curl': ['Incline bench par pet ke bal leto, chest bench ke upar wale kinare par.', 'Haath dumbbell ke saath seedhe neeche latakne do.', 'Kohniyan hilaye bina dumbbell ko upar curl karo.', 'Upar zor se squeeze karo.', 'Dheere neeche lao.'],
  'Preacher Curl (EZ Bar)': ['Preacher bench par baitho, baglein pad ke upar.', 'EZ bar ko andar wale angle par pakdo.', 'Upper arm pad par tika ke bar ko upar curl karo.', 'Upar squeeze karo.', 'Dheere neeche lao, poora seedha karte waqt jhatka mat do.'],
  'Preacher Curl (Dumbbell)': ['Preacher bench par baitho, ek haath ka upper arm pad par tikao.', 'Dumbbell ko hatheli upar karke pakdo.', 'Dumbbell ko upar curl karo, arm pad se mat uthao.', 'Upar squeeze karo.', 'Dheere neeche lao. Phir doosra haath karo.'],
  'Machine Bicep Curl': ['Machine ki seat aisi set karo ki kohni machine ke ghoomne wale point ke saamne ho.', 'Upper arm pad par tika ke handle pakdo.', 'Handle ko upar curl karo.', 'Upar squeeze karo.', 'Dheere wapas jao, weight ko tikne mat do.'],
  'Rope Hammer Curl (Cable)': ['Cable ko sabse neeche set karo aur rope lagao.', 'Rope ko hatheliyan aamne-saamne karke pakdo.', 'Kohniyan body ke paas rakh ke rope ko kandhe ki taraf upar lao.', 'Upar squeeze karo.', 'Dheere neeche jao.'],
  'Bayesian Cable Curl': ['Cable ko neeche set karo aur single handle lagao.', 'Machine ki taraf peeth karke khade ho, ek kadam aage, haath peeche ki taraf khincha hua.', 'Kohni ko body ke peeche hi rakh ke handle ko aage-upar curl karo.', 'Upar squeeze karo.', 'Dheere wapas jao aur biceps ka stretch mehsoos karo. Phir doosra haath.'],
  'Single-arm Cable Curl': ['Cable ko neeche set karo aur single handle lagao.', 'Ek haath se handle pakdo, hatheli upar.', 'Kohni body ke paas rakh ke handle ko kandhe ki taraf curl karo.', 'Upar squeeze karo.', 'Dheere neeche lao. Phir doosra haath karo.'],
  'Reverse Curl': ['EZ bar ko hatheliyan neeche karke pakdo.', 'Seedhe khade ho, kohniyan body ke paas.', 'Isi grip me bar ko kandhe ki taraf curl karo.', 'Upar 1 second ruko.', 'Dheere neeche lao, kalaai seedhi rakho.'],
  'Zottman Curl': ['Dumbbell pakdo, hatheliyan upar.', 'Normal curl ki tarah dumbbell upar lao.', 'Upar pahunch kar kalaai ghuma ke hatheliyan neeche kar do.', 'Isi grip me dheere neeche lao.', 'Neeche phir hatheliyan upar karo aur agla rep karo.'],
  'Drag Curl': ['Barbell ko hatheliyan upar karke kandhe jitni grip se pakdo.', 'Kohniyan peeche ki taraf jaane do.', 'Bar ko pet aur chest se ragadte hue upar khincho.', 'Upar squeeze karo.', 'Isi raaste se dheere neeche lao.'],
  '21s Bicep Curl': ['Barbell ko hatheliyan upar karke pakdo.', 'Pehle 7 reps: neeche se sirf aadhe raaste tak (kohni 90 degree).', 'Agle 7 reps: aadhe raaste se upar kandhe tak.', 'Aakhri 7 reps: poora neeche se upar tak.', 'Beech me rest mat lo, sab ek saath karo.'],
  'Cross-body Hammer Curl': ['Dumbbell ko hatheliyan andar ki taraf karke pakdo.', 'Ek dumbbell ko body ke aage se ulte kandhe ki taraf upar lao.', 'Upar 1 second ruko.', 'Dheere neeche lao.', 'Phir doosre haath se karo.'],
  'Band Curl': ['Band ko dono pairon ke neeche dabao.', 'Handles hatheliyan upar karke pakdo.', 'Kohniyan body ke paas rakh ke handles ko upar curl karo.', 'Upar squeeze karo.', 'Dheere neeche lao, band ka tension bana rahe.'],
  'Wide-grip Barbell Curl': ['Barbell ko kandhe se chaudi grip se pakdo, hatheliyan upar.', 'Seedhe khade ho, kohniyan body ke paas.', 'Bar ko kandhe ki taraf curl karo, body mat jhulao.', 'Upar squeeze karo.', 'Dheere neeche lao aur haath seedhe karo.'],
  'Reverse Cable Curl (Zig-zag)': ['Cable ko sabse neeche set karo aur zig-zag bar lagao.', 'Bar ko hatheliyan neeche karke pakdo.', 'Kohniyan body ke paas rakh ke bar ko upar curl karo.', 'Upar 1 second ruko.', 'Dheere neeche lao, kalaai seedhi rakho.'],
  'Tricep Pushdown': ['Cable ko upar set karo aur seedhi bar lagao.', 'Bar ko hatheliyan neeche karke pakdo, kohniyan body se chipki.', 'Sirf kohni seedhi karte hue bar ko jaangh tak neeche dhakelo.', 'Neeche triceps squeeze karo.', 'Dheere upar lao, kohniyan apni jagah par rahein.'],
  'Tricep Pushdown (Rope)': ['Cable ko upar set karo aur rope lagao.', 'Rope ko hatheliyan aamne-saamne karke pakdo, kohniyan body ke paas.', 'Rope ko neeche dhakelo aur neeche pahunch kar dono sire bahar ki taraf kholo.', 'Neeche triceps squeeze karo.', 'Dheere upar lao.'],
  'Tricep Pushdown (V-bar)': ['Cable ko upar set karo aur V-bar lagao.', 'V-bar pakdo, kohniyan body se chipki.', 'Bar ko jaangh tak neeche dhakelo, haath poore seedhe.', 'Neeche triceps squeeze karo.', 'Dheere upar lao.'],
  'Reverse-grip Tricep Pushdown': ['Cable ko upar set karo aur seedhi bar lagao.', 'Bar ko hatheliyan upar karke pakdo.', 'Kohniyan body ke paas rakh ke bar ko neeche dhakelo.', 'Neeche triceps squeeze karo.', 'Dheere upar lao.'],
  'Single-arm Tricep Pushdown': ['Cable ko upar set karo aur single handle lagao.', 'Ek haath se handle pakdo, kohni body ke paas.', 'Handle ko neeche dhakelo jab tak haath seedha na ho.', 'Neeche squeeze karo.', 'Dheere upar lao. Phir doosra haath.'],
  'Overhead Cable Tricep Extension': ['Cable ko neeche ya beech me set karo aur rope lagao.', 'Machine ki taraf peeth karke khade ho, rope sir ke peeche, kohniyan upar.', 'Kohniyan hilaye bina haath aage-upar seedhe karo.', 'Upar triceps squeeze karo.', 'Dheere wapas sir ke peeche lao.'],
  'Overhead Tricep Extension': ['Ek dumbbell ko dono haath se pakad kar sir ke upar le jao.', 'Kohniyan upar ki taraf aur kaan ke paas rakho.', 'Dumbbell ko dheere sir ke peeche neeche lao.', 'Kohniyan hilaye bina dumbbell wapas upar dhakelo.', 'Upar triceps squeeze karo.'],
  'One-arm Overhead Tricep Extension': ['Baitho ya khade ho, ek haath me dumbbell lekar sir ke upar le jao.', 'Kohni upar ki taraf aur sir ke paas rakho; doosre haath se kohni ko sahara de sakte ho.', 'Dumbbell ko dheere sir ke peeche neeche lao.', 'Kohni hilaye bina haath wapas seedha karo.', 'Ek haath ke reps poore karke doosra haath karo.'],
  'Skull Crusher': ['Flat bench par leto, barbell ko chest ke upar seedhe haath me pakdo.', 'Haath thoda sir ki taraf jhukao.', 'Sirf kohni mod ke bar ko maathe ki taraf dheere neeche lao.', 'Kohniyan andar rakhte hue bar ko wapas upar dhakelo.', 'Upar triceps squeeze karo.'],
  'EZ Bar Skull Crusher': ['Flat bench par leto, EZ bar ko andar wale angle par pakdo.', 'Bar ko chest ke upar seedhe haath me rakho.', 'Kohni mod ke bar ko maathe ki taraf dheere neeche lao.', 'Wapas upar dhakelo, kohniyan bahar mat failao.', 'Upar triceps squeeze karo.'],
  'Dumbbell Skull Crusher': ['Flat bench par leto, dono haath me dumbbell, hatheliyan aamne-saamne.', 'Dumbbell chest ke upar seedhe haath me rakho.', 'Kohni mod ke dumbbell ko kaan ke paas tak neeche lao.', 'Wapas upar dhakelo.', 'Upar triceps squeeze karo.'],
  'Close-grip Bench Press': ['Flat bench par leto, barbell ko kandhe jitni ya thodi kam chaudi grip se pakdo.', 'Bar ko chest ke neeche wale hisse tak dheere lao.', 'Kohniyan body ke paas rakho, bahar mat failao.', 'Bar ko wapas upar dhakelo.', 'Upar haath seedhe karke triceps squeeze karo.'],
  'JM Press': ['Flat bench par leto, barbell ko close grip se pakdo.', 'Kohniyan aage ki taraf rakh ke bar ko gale ke upar wale hisse ki taraf neeche lao.', 'Neeche bar aur kohniyan dono thoda mudi hui ho.', 'Triceps se bar ko wapas upar dhakelo.', 'Upar haath seedhe karo.'],
  'French Press': ['Bench par baitho, EZ bar ko close grip se pakad kar sir ke upar le jao.', 'Kohniyan upar ki taraf, kaan ke paas.', 'Bar ko dheere sir ke peeche neeche lao.', 'Kohniyan hilaye bina wapas upar dhakelo.', 'Upar triceps squeeze karo.'],
  'Tricep Kickback (Dumbbell)': ['Bench par ek ghutna aur ek haath tikao, peeth seedhi.', 'Doosre haath me dumbbell, upper arm body ke barabar peeche.', 'Kohni hilaye bina haath ko peeche seedha karo.', 'Peeche triceps squeeze karo.', 'Dheere wapas lao. Phir doosra haath.'],
  'Tricep Kickback (Cable)': ['Cable ko neeche set karo, single handle ya bina handle ke pakdo.', 'Kamar se aage jhuko, upper arm body ke barabar.', 'Kohni hilaye bina haath ko peeche seedha karo.', 'Peeche squeeze karo.', 'Dheere wapas lao. Phir doosra haath.'],
  'Seated Dip Machine': ['Machine par seedhe baitho, seat aisi rakho ki handles kandhe ke paas hon.', 'Handles pakdo, kohniyan peeche ki taraf.', 'Handles ko neeche dhakelo jab tak haath seedhe na ho.', 'Neeche triceps squeeze karo.', 'Dheere upar wapas jao.'],
  'Machine Tricep Extension': ['Seat aisi set karo ki kohni machine ke ghoomne wale point ke saamne ho.', 'Upper arm pad par tika ke handles pakdo.', 'Handles ko dhakel ke haath seedhe karo.', 'Triceps squeeze karo.', 'Dheere wapas jao.'],
  'Treadmill Walk (minutes)': ['Treadmill par chadho aur speed dheere-dheere 4 se 6 km/h tak badhao.', 'Seedhe khade raho, nazar saamne, kandhe dheele.', 'Normal kadam lo, edi se zameen chhoo ke panje tak aao, haath swing hone do.', 'Handles pakad ke mat chalo, sirf balance ke liye halka chhuo.', 'Khatam karne se pehle 1-2 minute speed kam karke dheere chalo.'],
  'Slow Walk (minutes)': ['Aaram se, dheere chalo, itna ki aaram se baat kar sako.', 'Seedhe khade raho, nazar saamne, kandhe dheele.', 'Chhote, aaram ke kadam lo, edi se zameen chhoo ke panje tak aao.', 'Haathon ko naturally swing hone do.', 'Saans normal rakho; thakaan ho to speed aur kam kar do.'],
  'Spider Curl (Barbell)': ['Incline bench par pet ke bal leto, chest bench ke upar wale kinare par.', 'Barbell ko kandhe jitni chaudi grip se pakdo, hatheli upar, haath seedhe neeche latke hue.', 'Kohni ko hilaye bina barbell ko kandhon ki taraf curl karo.', 'Upar biceps ko squeeze karo.', 'Dheere-dheere control me neeche lao, jhatka mat do.'],
  'Overhead Cable Tricep Extension (Hammer Grip)': ['Cable ko neeche set karo aur V-bar ya do handle lagao, jisme hatheliyan aamne-saamne rahein (hammer grip).', 'Machine ki taraf peeth karke khade ho jao, ek pair aage, handle sir ke peeche.', 'Kohniyan upar aur sir ke paas rakho, upper arm hilna nahi chahiye.', 'Haath seedhe karte hue handle ko sir ke upar le jao, triceps squeeze karo.', 'Dheere-dheere wapas sir ke peeche lao.'],
  'Close-Grip Pull-up': ['Pull-up bar ko kandhe se patli grip se pakdo, hatheli saamne ki taraf.', 'Haath seedhe karke latko, kandhe neeche aur core tight.', 'Kohniyan body ke paas rakhte hue khud ko upar khincho jab tak thodi bar ke upar na aa jaaye.', 'Upar biceps aur lats squeeze karo.', 'Dheere-dheere control me neeche aao, jhool ke mat karo.'],
  "Easy Run": ["Itni dheeme speed rakho ki daudte hue aaram se baat kar sako.", "Pehle 5 minute aur bhi dheere shuru karo, body garam hone do.", "Chhote kadam, seedhi body, kandhe dheele aur haath 90 degree mude.", "Saans naak aur munh dono se, ek rhythm me lo.", "Khatam karke 3-5 minute walk aur halki stretching karo."],
  "Long Run": ["Hafte ka sabse lamba run: Easy run jitni dheemi speed rakho.", "Paani saath rakho; 60 minute se lamba ho to beech me ghoont lete raho.", "Pehla aadha hissa jaan-boojh ke dheere karo, baad me energy bachi rahegi.", "Form par dhyan: seedhi body, chhote kadam, kandhe dheele.", "Baad me walk, stretching aur achha khana, recovery zaroori hai."],
  "Recovery Run": ["Bhaari workout ya race ke agle din, chhota aur bahut dheema run.", "Speed Easy run se bhi kam rakho; thakaan lage to walk kar lo.", "Aam taur par 20-30 minute kaafi hai.", "Dard ho to ruk jao, recovery run me dard nahi hona chahiye.", "Baad me halki stretching aur paani."],
  "Tempo Run": ["10 minute Easy run se warm-up karo.", "Phir \"thoda mushkil par sambhalne layak\" speed par daudo, sirf 2-3 shabd bol sako.", "Ye speed 15-30 minute tak ek jaisi rakho.", "Saans aur kadam ka rhythm barabar rakho, shuru me bahut tez mat bhaago.", "10 minute dheere daud kar cool-down karo."],
  "Progression Run": ["Easy speed se shuru karo.", "Run ko 3 hisson me baanto: har hissa pichhle se thoda tez.", "Aakhri hissa Tempo run jitna tez ho, poori jaan nahi lagani.", "Speed dheere-dheere badhao, achanak nahi.", "Khatam karke 5 minute walk karo."],
  "Time Trial": ["Ek tay distance (jaise 1 km, 5 km) poori koshish se daudo aur time note karo.", "Pehle 10-15 minute warm-up: Easy run + 3-4 Strides.", "Shuru bahut tez mat karo; pehla km sabse tez nahi hona chahiye.", "Aakhri hisse me poori jaan lagao.", "Baad me 10 minute dheere cool-down; ye test 4-6 hafte me ek baar karo."],
  "Intervals": ["10 minute Easy run + kuch Strides se warm-up karo.", "Tay distance (jaise 400 m) tez speed par daudo: har round ek set.", "Round ke baad dheere jog ya walk karke rest lo (jaise 90 second).", "Har round ki speed lagbhag ek jaisi rakho, pehle round me sab mat lagao.", "10 minute dheere daud kar cool-down karo."],
  "Fartlek": ["Easy run se shuru karo, 10 minute warm-up.", "Beech-beech me 30 second se 2 minute tak tez daudo.", "Phir utni hi der dheere daud ke saans wapas lao.", "Ye tez-dheema ka khel mann se karo, jaise agle khambe tak tez.", "Aakhri 10 minute dheere daud kar khatam karo."],
  "Hill Repeats": ["10 minute Easy run se warm-up karo aur ek chadhai dhoondo.", "Chadhai par 30-60 second tez daudo: aage jhuko mat, ghutne upar, haath tez chalao.", "Utar ke neeche dheere walk ya jog karke aao, ye rest hai.", "Har chadhai ek set hai; 4-8 rounds se shuru karo.", "10 minute flat par dheere daud ke cool-down karo."],
  "Strides": ["Easy run ke baad ya warm-up me, seedhi flat jagah par.", "Lagbhag 80-100 m tak dheere se speed badhao, beech me tez par aaram se.", "Form par dhyan: seedhi body, haath tez, kadam halke.", "Phir dheere ruko aur walk karke wapas aao.", "4-6 strides karo; har ek ek set."],
  "Run-Walk": ["Naye runners ke liye: kuch minute daudo, phir kuch minute walk.", "Jaise 1 minute dheere daudo, 2 minute walk; ise 20-30 minute dohrao.", "Daudne wala hissa itna dheema ho ki saans na phoole.", "Har hafte daudne ka time thoda badhao, walk ka kam karo.", "Khatam karke stretching karo."],
  "Treadmill Run": ["Treadmill par chadh ke pehle 3-5 minute walk se shuru karo.", "Incline 1% rakho, isse sadak jaisa lagta hai.", "Speed dheere badhao; handle mat pakdo, haath normal chalao.", "Belt ke beech me raho, neeche mat dekho, saamne dekho.", "Khatam karne se pehle speed kam karke 3 minute walk, phir rukna."],
  "Outdoor Walk": ["Tez kadam se chalo, itna ki saans thodi tez ho par baat kar sako.", "Seedhe khade raho, nazar saamne, kandhe dheele.", "Haath kohni se mod ke kadam ke saath chalao.", "Eddi pehle zameen par, phir panje se aage dhakelo.", "Aakhri 5 minute dheere chal ke khatam karo."],
  'Tricep Dip': ['Parallel bars pakad ke body upar uthao, haath seedhe.', 'Body ko seedha rakho, aage zyada mat jhuko.', 'Kohni mod ke dheere neeche jao jab tak kohni 90 degree na ho.', 'Haath seedhe karte hue wapas upar dhakelo.', 'Upar triceps squeeze karo.'],
  'Bench Dip': ['Bench ke kinare par haath tikao, ungliyan aage ki taraf.', 'Pair aage seedhe ya ghutne mod ke rakho, hips bench ke saamne.', 'Kohni mod ke body ko dheere neeche lao.', 'Haath seedhe karte hue wapas upar aao.', 'Kandhe kaan se door rakho.'],
  'Bench Dip (Weighted)': ['Ek bench par peeche haath tikao aur pair doosre bench par seedhe rakho.', 'Kisi se jaangh par plate rakhwao.', 'Kohni mod ke body ko dheere neeche lao.', 'Haath seedhe karte hue wapas upar aao.', 'Plate ko jaangh par sambhal ke rakho, set ke baad dheere utaro.'],
  'Band Tricep Pushdown': ['Band ko upar kisi mazboot jagah par baandho.', 'Band pakdo, kohniyan body ke paas.', 'Band ko neeche khincho jab tak haath seedhe na ho.', 'Neeche squeeze karo.', 'Dheere upar wapas jao.'],
  'Wrist Curl': ['Bench par baitho, forearms jaangh par tikao, hatheliyan upar.', 'Haath me dumbbell, kalaai ghutne ke aage latki ho.', 'Kalaai neeche jhukao.', 'Sirf kalaai se dumbbell ko upar curl karo.', 'Dheere wapas neeche lao.'],
  'Reverse Wrist Curl': ['Bench par baitho, forearms jaangh par tikao, hatheliyan neeche.', 'Haath me dumbbell, kalaai ghutne ke aage latki ho.', 'Sirf kalaai se dumbbell ko upar uthao.', 'Upar 1 second ruko.', 'Dheere neeche lao.'],
  'Barbell Wrist Curl': ['Bench par baitho, forearms jaangh par, hatheliyan upar, barbell pakdo.', 'Kalaai ghutne ke aage latki ho.', 'Kalaai neeche jhukao.', 'Sirf kalaai se bar ko upar curl karo.', 'Dheere wapas neeche lao.'],
  'Machine Wrist Curl': ['Machine par baitho, forearms pad par tikao, hatheliyan upar.', 'Handle pakdo, kalaai pad ke kinare se aage ho.', 'Kalaai neeche jhukao.', 'Sirf kalaai se handle ko upar curl karo.', 'Dheere wapas neeche lao.'],
  'Machine Reverse Wrist Curl': ['Machine par baitho, forearms pad par tikao, hatheliyan neeche.', 'Handle pakdo, kalaai pad ke kinare se aage ho.', 'Sirf kalaai se handle ko upar uthao.', 'Upar 1 second ruko.', 'Dheere neeche lao.'],
  'Plate Pinch (seconds)': ['Do plates ko chikni side bahar karke saath rakho.', 'Ungliyon aur angoothe se plates ko pinch karke pakdo.', 'Plates ko utha ke seedhe khade ho, haath neeche.', 'Jitni der ho sake pakad ke rakho.', 'Time likho. Plates pair par na girein, dhyaan rakho.'],
  'Dead Hang (seconds)': ['Pull-up bar ko kandhe jitni grip se pakdo.', 'Pair zameen se utha ke seedhe latak jao.', 'Kandhe thode active rakho, body ko jhulao mat.', 'Jitni der ho sake latke raho.', 'Time likho aur dheere neeche aao.']
  };
  window.exSteps = ex0 => { if (ex0 && Array.isArray(ex0.steps) && ex0.steps.length) return ex0.steps.map(String); const ex = ex0 && ex0.imgName ? { ...ex0, name: ex0.imgName } : ex0; try { const r = ex.muscle === 'Chest' ? chest(ex) : ex.muscle === 'Back' ? back(ex) : ex.muscle === 'Legs' ? legs(ex) : ex.muscle === 'Shoulders' ? shoulders(ex) : ARMS[ex.name] || null; return r && r.map(cap); } catch (e) { return null; } };
})();
