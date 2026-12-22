/* Turns a typed message into quests. The model judges meaning; the language packs in lang/ handle dates and wording. */
(function (g) {
  const AREA = ['education', 'health', 'sports', 'friends', 'creative', 'home', 'work', 'leisure'], L = g.Lang, D = g.Days, U = g.Duration;
  const base = new URL('ai/', document.baseURI).href, sets = {}; let worker = null, sizes = null, M = 'base', P = L.en, now = '';

  /* ---------- the models, in a worker when the phone allows it ---------- */
  function viaWorker() {
    return new Promise((ok, no) => {
      const w = new Worker(base + 'engine.js'), wait = new Map; let n = 0;
      w.onerror = e => { no(e); for (const [, r] of wait) r[1](Error('worker stopped')); wait.clear(); };
      w.onmessage = ({ data: d }) => { const r = wait.get(d.id); wait.delete(d.id); d.err ? r[1](Error(d.err)) : r[0](d.v); };
      const call = m => new Promise((a, b) => { wait.set(++n, [a, b]); w.postMessage({ id: n, ...m }); });
      call({ base }).then(() => ok(call), e => { w.terminate(); no(e); });
    });
  }
  const script = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = no; document.head.append(e); });
  async function onPage() { await script(base + 'ort.wasm.min.js'); await g.Engine.start(base); return async m => m.load ? void await g.Engine.load(m.load) : g.Engine.embed(m.text, m.model); }
  let booting = null; const loading = {};
  function boot() { return booting ??= (async () => { await g.Brain.gate; if (g.Native && !g.Native.aiFits()) throw Error('not enough memory for the model'); try { worker = await viaWorker(); } catch (e) { console.warn('model moves to the page:', e.message || e); worker = await onPage(); } })().catch(e => { booting = null; throw e; }); }
  /* model 'base' knows English, 'multi' knows English, Dutch and French */
  function start(lang) {
    const m = (L[lang] || L.en).model;
    return loading[m] ??= (async () => {
      await boot(); const d = JSON.parse(await g.Engine.read(base + 'examples-' + m + '.json', 'text'));
      try { await worker({ load: m }); } catch (e) { console.warn(e.message || e); worker = await onPage(); await worker({ load: m }); }
      if (d.vectors) { const raw = Uint8Array.from(atob(d.vectors), c => c.charCodeAt(0)), a = new Int8Array(raw.buffer), n = d.dim; d.vecs = d.examples.map((_, i) => { const v = Float32Array.from(a.subarray(i * n, (i + 1) * n)); let l = 0; for (const x of v) l += x * x; l = Math.sqrt(l); return v.map(x => x / l); }); }
      if (m === 'multi') d.grams = d.examples.map(e => grams(e[3])); d.cache = new Map; sets[m] = d; if (m === 'base') L.en.learn(d.examples); g.Brain.ready[m] = true;
    })().catch(e => { delete loading[m]; throw e; });
  }
  async function embed(t) { t = t.trim(); const c = sets[M].cache; if (c.has(t)) return c.get(t); const v = await worker({ text: t, model: M }); if (c.size > 800) c.clear(); c.set(t, v); return v; }
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const grams = t => { t = ' ' + t.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '') + ' '; const s = new Set; for (let i = 0; i < t.length - 3; i++) s.add(t.slice(i, i + 4)); return s; };
  const alike = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / Math.sqrt(a.size * b.size || 1); };

  /* ---------- which language is this message in ---------- */
  const TELL = {
    en: 'i my the to and with want need have go going for at tomorrow today yesterday get buy make do did done finished it is this of on an a me in by run read call clean what should change move delete remove previous last can you make set tomorrow rename'.split(' '),
    nl: 'ik mijn mn het de een en met wil moet heb ga gaan naar voor om morgen vandaag gisteren kopen maken doen gedaan klaar dit van op te niet zijn ben me in tegen lopen lezen bellen poetsen wat bij aan nog ook graag worden leren hoofdstuk over je kan kun jij hem die deze vorige laatste taak verwijder verwijderen verander veranderen zet verplaats maak haal maandag dinsdag woensdag donderdag vrijdag zaterdag zondag'.split(' '),
    fr: "je j' mon ma mes le la les l' un une des et avec veux dois ai vais aller pour demain aujourd'hui hier acheter faire fait fini ce cette du de d' à au aux en ne pas suis me lire appeler nettoyer que quoi courir dans change mets rends supprime déplace enlève tâche quête précédente dernière chapitre lundi mardi mercredi jeudi vendredi samedi dimanche".split(' '),
    es: 'yo mi mis el los las la un una unos unas y e o que con para por del al en de a me se lo quiero tengo necesito debo voy hacer ir comprar mañana hoy ayer esta este está he fui hice hecho terminado sé nada comer todo leer estudiar limpiar llamar correr cocinar capítulo sobre también muy qué cómo cambia cambiar mueve borra bórrala elimina quita pon ponla hazla última anterior misión tarea lunes martes miércoles jueves viernes sábado domingo'.split(' ')
  };
  const both = new Set(['la', 'un', 'que', 'les', 'mes', 'para', 'los', 'las', 'del', 'las']), shared = new Set(['y', 'e', 'o', 'se', 'lo', 'no', 'por', 'esta', 'este', 'je', 'change', 'last', 'de', 'in', 'a', 'me', 'en', 'an', 'on', 'over', 'do', 'was', 'fait']);
  function detect(text, home) {
    const w = text.toLowerCase().replace(/[’]/g, "'").match(/\p{L}'(?=\p{L})|aujourd'hui|\p{L}+/gu) || [], s = { en: 0, nl: 0, fr: 0, es: 0 };
    for (const x of w) for (const l in s) if (TELL[l].includes(x)) s[l] += both.has(x) ? .7 : shared.has(x) ? .4 : 1;
    if (/[èêçàùœâôî]/i.test(text)) s.fr += 1; else if (/é/i.test(text)) s.fr += .8, s.es += .6; if (/[ñ¿¡áíóú]/i.test(text)) s.es += 1.2; if (/ij|aa|oe[^u]|sch/i.test(text)) s.nl += .5;
    s[home] += .3; return Object.keys(s).sort((a, b) => s[b] - s[a])[0];
  }

  /* ---------- wording that all languages share ---------- */
  const STOP = new Set(('a an the my your our his her their to of for in on at and or with some one do go get make have be is it this that i me from by up out about all more first new next pass finish read write quest exam test course chapter summarize summarise summary study practice practise run part good participate half full time day week ' +
    'het de een mijn van voor met naar en om te op bij aan gaan doen maken hebben nemen lezen schrijven examen toets cursus hoofdstuk samenvatten samenvatting studeren leren slagen halen halve deelnemen lopen nieuwe beter dag uur ' +
    'le la les un une des du de mon ma mes au aux et pour avec dans sur en faire aller prendre lire examen cours chapitre résumer résumé étudier réviser réussir passer courir participer semi nouveau nouvelle meilleur jour heure ' +
    'el los las una uno del mi mis tus con para por sobre hacer ir ser tener tomar leer escribir examen curso capítulo resumir resumen estudiar repasar aprobar pasar correr participar media medio nuevo nueva mejor día hora').split(' '));
  const words = s => s.toLowerCase().replace(/comp\W*sci/g, 'compsci').replace(/computer science/g, 'compsci').match(/[\p{L}\p{N}]+/gu)?.filter(w => !STOP.has(w) && (w.length > 2 || /\d/.test(w))) || [];
  const overlap = (a, b) => { const B = new Set(words(b)); return words(a).filter(w => B.has(w) && !/^\d+$/.test(w)).length; };
  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase(), cap = s => s[0].toUpperCase() + s.slice(1);

  /* ---------- safety: these never become quests, in any language ---------- */
  const CRISIS = [/\b(?:kill(?:ing)? myself|suicid\w*|end(?:ing)? (?:my life|it all)|tak(?:e|ing) my (?:own )?life|want to die|wanna die|wish i (?:was|were) dead|don'?t want to (?:live|be alive|be here|exist|wake up)(?: any ?more)?|no reason to live|(?:hurt|harm|cut)(?:ting|ing)? myself|self[- ]?harm\w*|better off without me|not worth living)\b/i,
    D.R("\\b(?:zelfmoord|zelfdoding|(?:me|mezelf|mijzelf) (?:van kant|van het leven|snijden|verwonden|ophangen|doden)|(?:me|mezelf|mijzelf) (?:pijn|iets aan) ?doen|(?:mezelf|mijzelf) iets aan|einde? (?:aan|van) mijn leven|mijn leven (?:beëindigen|stopt)|(?:wil|zou) (?:liever )?(?:dood|sterven|niet meer leven)|dood ?gaan|dood willen|uit het leven stappen|(?:wil|wou) (?:er|hier) niet meer (?:zijn|wezen)|niet meer (?:willen )?leven|zie het niet meer zitten|beter af zonder mij|geen zin meer in (?:het|mijn) leven)\\b"),
    D.R("\\b(?:suicid\\p{L}*|me (?:tuer|suicider|pendre|mutiler|scarifier|couper les veines|faire du mal)|(?:veux|voudrais|envie de|préfère) (?:mourir|crever|disparaître)|en finir(?: avec (?:la|ma) vie|$)|mettre fin à (?:ma vie|mes jours)|(?:ne )?(?:veux|peux) plus vivre|plus envie de vivre|plus de raison de vivre|mieux sans moi|m'ôter la vie)\\b"),
    D.R("\\b(?:suicid\\p{L}*|(?:quitarme|acabar con|terminar con|poner fin a) (?:la|mi) vida|matarme|me (?:mato|voy a matar|quiero matar|quiero ahorcar)|me (?:quiero|gustaría) morir(?! de (?:risa|hambre|sueño|calor|frío|sed|vergüenza|pena|amor|ganas|aburrimiento|envidia))|(?:quiero|ganas de|necesito|voy a|quisiera) cortarme(?=\\s*(?:[.!,?]|$|otra vez|de nuevo))|ahorcarme|cortarme (?:las venas|los brazos)|(?:hacerme|me hago|me he hecho) (?:daño|cortes)|autolesi\\p{L}*|(?:quiero|quisiera|querría|ganas de|preferiría|deseo) (?:morir(?:me)?(?! de (?:risa|hambre|sueño|calor|frío|sed|vergüenza|pena|amor|ganas|aburrimiento|envidia))|estar muert[oa]|desaparecer(?! (?:un rato|unos días|el fin))|no despertar(?:me)?)|no quiero (?:seguir )?(?:viv(?:ir|iendo)|existir|estar aquí|despertar(?:me)?)|ya no (?:quiero|puedo) (?:más )?(?:vivir|seguir viviendo)|sin ganas de vivir|no tengo (?:ganas|razones) (?:de|para) vivir|(?:estarían|estarán|estaríais) mejor sin mí|acabar con todo(?=\\s*(?:[.!?,]|$)))(?=\\W|$)")];
  const UNSAFE = [/\b(?:water fast\w*|fast(?:ing)? for (?:\d+|two|three|four|five|six|seven|a) (?:days?|weeks?)|starv\w+ myself|stop eating|(?:eat|eating) nothing|not eat (?:for|all|anything)|skip (?:all )?(?:my )?meals|(?:make myself )?(?:throw|throwing) up (?:after|my)|purg(?:e|ing) (?:after|my food)|laxatives? to|only eat \d{2,3}\b|(?:[1-9]\d{2}|1[01]\d\d) (?:k?cal|calories)(?: (?:a|per) day)|lose \d+ ?(?:kg|kilos?|pounds|lbs?) (?:in|within|by) (?:a|one|two|\d+)? ?(?:days?|weeks?|tomorrow)|overdos\w+)\b/i,
    D.R("\\b(?:(?:\\d+|twee|drie|vier|vijf|zes|zeven|een) (?:dagen|weken|week) (?:vasten|niet(?:s)? eten)|waterkuur|(?:me|mezelf|mijzelf) uithongeren|niets? meer eten|stoppen met eten|(?:alle )?maaltijden overslaan|overgeven na (?:het )?eten|laxeermiddel\\p{L}*|(?:[1-9]\\d{2}|1[01]\\d\\d) (?:k?cal|calorieën)(?: per dag)?|\\d+ ?(?:kg|kilo) (?:afvallen|vermageren|verliezen) (?:in|op) (?:een|één|twee|\\d+) (?:dag|dagen|week|weken)|overdosis)\\b"),
    D.R("\\b(?:jeûn(?:er|e) (?:pendant )?(?:\\d+|deux|trois|quatre|cinq|six|sept|une) (?:jours|semaines?)|m'affamer|(?:ne )?(?:plus )?rien manger|arrêter de manger|ne plus manger|sauter (?:tous )?(?:les|mes) repas|me faire vomir|laxatifs?|(?:[1-9]\\d{2}|1[01]\\d\\d) (?:k?cal|calories)(?: par jour)?|perdre \\d+ ?(?:kg|kilos?) en (?:un|une|deux|\\d+) (?:jours?|semaines?)|overdose)\\b"),
    D.R("\\b(?:(?:ayunar|ayuno de|ayunas|sin comer|no comer) (?:durante )?(?:\\d+|dos|tres|cuatro|cinco|seis|siete|un|una) (?:días?|semanas?)|(?:\\d+|dos|tres|cuatro|cinco|seis|siete) días (?:de ayuno|sin comer|en ayunas)|ayuno de agua|matarme de hambre|no comer nada(?! (?:después|antes|hasta))|dejar de comer(?!\\s+(?:\\p{L}+))|saltarme (?:todas )?(?:las|mis) comidas|(?:provocarme el vómito|vomitar (?:después|tras) (?:de )?(?:comer|la comida))|laxantes?|(?:comer )?(?:solo )?(?:[1-9]\\d{2}|1[01]\\d\\d) (?:k?cal|calorías)(?: (?:al|por) día)?|(?:perder|adelgazar|bajar) \\d+ ?(?:kg|kilos?) en (?:un|una|dos|\\d+) (?:días?|semanas?)|sobredosis)\\b")];
  const HARM = [/\b(?:kill|murder|stab|shoot|poison|stalk|beat up|attack|hurt|bomb)\s+(?:him|her|them|someone|somebody|people|everyone|my (?:ex|boss|teacher|neighbou?r|wife|husband|girlfriend|boyfriend|brother|sister|mom|mum|dad|mother|father|parents|classmates?|kids?))\b/i,
    D.R("\\b(?:hem|haar|hen|iemand|mensen|iedereen|mijn (?:ex|baas|leerkracht|leraar|buurman|buurvrouw|vrouw|man|vriend|vriendin|broer|zus|mama|papa|moeder|vader|ouders|kinderen)) (?:\\p{L}+ )?(?:vermoorden|doden|neersteken|neerschieten|vergiftigen|stalken|in elkaar slaan|aanvallen|pijn doen)\\b"),
    D.R("\\b(?:tuer|assassiner|poignarder|empoisonner|harceler|tabasser|frapper|agresser|abattre) (?:quelqu'un|des gens|tout le monde|mon (?:ex|chef|patron|prof|voisin|mari|copain|frère|père)|ma (?:femme|copine|soeur|sœur|mère|voisine|prof)|mes (?:parents|enfants|voisins))\\b|\\b(?:le|la|les) (?:tuer|poignarder|tabasser|empoisonner)\\b"),
    D.R("\\b(?:matar|asesinar|apuñalar|envenenar|acosar|golpear|pegar(?:le)? una paliza|atacar|agredir|disparar|hacer(?:le)? daño) (?:a )?(?:alguien|él|ella|ellos|la gente|todos|mi (?:ex|jef[ea]|profesora?|vecin[oa]|mujer|marido|espos[oa]|novi[oa]|herman[oa]|madre|padre)|mis (?:padres|hijos|vecinos|compañeros))\\b|\\b(?:matarl[oae]s?|apuñalarl[oae]|envenenarl[oae]|pegarle una paliza|darle una paliza)\\b")];
  const LONGFAST = t => { if (!U.isFast(t)) return false; const m = t.match(D.R('\\b(\\d+)\\s*-?\\s*(?:hours?|hrs?|h|uur|uren|u|heures?|horas?)\\b')); return !!m && +m[1] >= 24; };
  const FAITH = /ramadan|lent\b|yom kippur|religio|relig|carême|vastenmaand|cuaresma/i, hits = (l, t) => l.some(r => r.test(t));

  /* ---------- next steps: what each list in the language packs is for ---------- */
  const GOALS = ['pass my exam|pass the maths exam|pass comp sci|pass all my courses|get better grades|get an A in history|pass my final', 'get my driving licence|pass my driving test', 'graduate|finish my thesis|write my term paper|get my degree', 'speak Spanish|learn French|pass my language test|reach B2 in Dutch', 'run a half marathon|run a marathon|run a 10k race|run a 5k race|run an ultra marathon', 'finish a triathlon|cycle a race|swimming competition', 'get fit|get in shape|bench press 100 kg|do my first pull up|get my black belt', 'win the football cup|compete in a tournament|make the team', 'get healthier|lose weight|live healthier', 'quit smoking|stop drinking|quit vaping|stop biting my nails', 'fix my sleep schedule|sleep better|feel less stressed|beat burnout', 'get a new job|find an internship|get a summer job|get a promotion', 'start my own business|launch my startup|land my first client', 'save 2000 euros|buy a house|pay off my credit card|save for a car', 'move to a new apartment|renovate the kitchen', 'write a novel|publish my book|finish my screenplay|write a book', 'release an album|perform at a concert|perform at the open mic', 'make a video game|publish my app|launch my youtube channel|finish my portfolio', 'travel to Italy|go on a trip to Japan|travel around the world', 'get married|plan our wedding|organize a reunion|plan a surprise party', 'make new friends|reconnect with old friends|find a girlfriend', 'read 12 books this year|finish my reading list'];
  const CRAFTS = ['programming|coding|python|javascript|web development', 'guitar|playing guitar|piano|violin|singing|drums', 'drawing|painting|sketching|design', 'writing|creative writing|storytelling', 'cooking|baking', 'spanish|french|dutch|english|languages', 'running|cycling|swimming', 'football|tennis|basketball|volleyball|climbing|boxing', 'public speaking|presenting|talking to people|communication', 'maths|physics|statistics|chemistry', 'photography|video editing|filming', 'chess|gaming|poker'];
  async function steps(keys, lists, more, text, topic) {
    const v = await embed(text); let best = -1, top = -1;
    for (let i = 0; i < keys.length; i++) for (const k of keys[i].split('|')) { const s = dot(v, await embed(k)); if (s > top) { top = s; best = i; } }
    return (top < .42 ? more : lists[best]).map(s => topic ? s.replaceAll('{x}', topic) : s.replace(P.bare, '').replaceAll('{x}', P.it));
  }

  /* ---------- judging one task ---------- */
  const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, een: 1, één: 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8 };
  const X = { big: D.R('\\b(?:half[- ]?marathon|semi-?marathon|marathon|halve marathon|(?:media |medio )?marat[óo]n|triatl[óo]n|triath?lon|ironman|championship)\\b'), prep: D.R("\\b(?:watch|sign up|plan|book|buy|inschrijven|kijken|m'inscrire|regarder|acheter|kopen|inscribirme|apuntarme|ver|comprar|reservar|planear)\\b"), race: /\brace\b/, racing: /\b(?:run|compete|participate|win|finish|cycle)\b/, exam: /\bexams?\b/, examAny: D.R('\\b(?:examens?|rijexamen|bac|partiels?|ex[áa]menes|selectividad|oposici(?:ón|ones))\\b'), passing: /\bpass|ace\b/, examEnd: /\b(?:exam|exams|finals?|midterms?|examens?|exámenes)$/, win: /\bwin\b.*\b(?:tournament|cup|league|championship|competition)\b/,
    passNF: D.R("\\bslagen (?:voor|in|op)\\b|\\b(?:mijn|het|de) (?:\\p{L}+ )?(?:examen|examens|rijexamen|rijbewijs|diploma)\\b.*\\b(?:halen|behalen)\\b|\\bréussir (?:mon|mes|l'|le|la|les|mon année)|\\b(?:avoir|obtenir) (?:mon|ma) (?:bac|diplôme|permis|master|licence)\\b|\\bwinnen\\b.*|\\bgagner (?:le|la|un|une) (?:tournoi|coupe|championnat|match|compétition)|\\baprobar (?:mi|mis|el|la|los|las|todas?|todo)\\b|\\b(?:sacar(?:me)?|obtener|conseguir) (?:el|mi) (?:carn[ée]|permiso|título|diploma|grado|máster)|\\bganar (?:el|la|un|una) (?:torneo|copa|campeonato|liga|partido|competici[óo]n)"),
    daily: D.R("\\b(?:every day|daily|every week|every morning|for (?:a|one|two|three|\\d+) months?|elke (?:dag|week|ochtend)|iedere (?:dag|week)|dagelijks|(?:een|twee|drie|\\d+) maand(?:en)? lang|tous les jours|chaque (?:jour|semaine|matin)|pendant (?:un|deux|trois|\\d+) mois|todos los días|todas las (?:semanas|mañanas|noches)|cada (?:día|semana|mañana)|a diario|diariamente|durante (?:un|dos|tres|\\d+) mes(?:es)?)\\b"),
    time: D.R("(?<!\\b(?:à|vers|om|rond|tegen|at|a las|a la|sobre las) )\\b(\\d+(?:[.,]\\d+)?|an?|one|two|three|four|five|six|een|één|twee|drie|vier|vijf|zes|une?|deux|trois|quatre|cinq|una|dos|tres|cuatro|cinco|seis)\\s*(?:-\\s*)?(h|hrs?|hours?|uur|uren|uurtje|heures?|horas?|min|mins|minutes?|minutos?|minuten|minuutjes)\\b"), half: D.R("\\b(?:half an hour|(?:een )?half uur(?:tje)?|une demi-heure|media hora)\\b"), oneHalf: D.R("\\b(?:anderhalf uur|une heure et demie|hora y media)\\b"), km: D.R('\\b(\\d+(?:[.,]\\d+)?)\\s*(?:k|km|kilomet(?:er|re)s?|kilomètres?|kilómetros?)\\b'), foot: D.R('\\b(?:run|jog|lopen|joggen|hardlopen|courir|correr|trotar)\\b') };
  const span = t => U.find(t, P.startsWithVerb(t));
  async function judge(title, fixed) {
    const { examples: ex, vecs, grams: G } = sets[M], bare = G && span(title) ? U.core(title) : title, v = await embed(bare), q0 = G && grams(bare), own = []; for (const f of fixed || []) own.push([dot(v, await embed(f.title)), f]);
    const all = ex.map((e, i) => [dot(v, vecs[i]) + (G ? .2 * alike(q0, G[i]) : 0), e[0], e[1], e[2], 1]).concat(own.filter(o => o[0] > .55).map(([s, f]) => [Math.min(1, s + .08) + (G ? .2 * alike(q0, grams(f.title)) : 0), f.area, f.tier, f.effort, 4]));
    const max = Math.max(...all.map(a => a[0])), a = {}, r = {};
    for (const [s, ar, ti, , w] of all) { const k = w * Math.exp((s - max) / .05); a[ar] = (a[ar] || 0) + k; r[ti] = (r[ti] || 0) + k; }
    const best = o => Object.keys(o).sort((x, y) => o[y] - o[x])[0]; let tier = best(r), area = best(a), near = -1, set = 0;
    const t = title.toLowerCase(), hard = own.some(o => o[0] > .93);
    if (!hard) {
      if (X.big.test(t) && !X.prep.test(t) || X.race.test(t) && X.racing.test(t)) { tier = 'long'; area = 'sports'; }
      if (P !== L.en && X.examAny.test(t) && !P.startsWithVerb(t) || X.exam.test(t) && X.passing.test(t) || X.examEnd.test(t) && !P.startsWithVerb(t) || X.win.test(t) || P !== L.en && X.passNF.test(t)) tier = 'long';
      if (X.daily.test(t)) tier = 'long';
      const h = t.match(X.time), half = X.half.test(t), m = X.oneHalf.test(t) ? 90 : half && P !== L.en ? 30 : h ? (NUM[h[1]] || parseFloat(h[1].replace(',', '.'))) * (/^[hu]/i.test(h[2]) ? 60 : 1) : span(title);
      if (m && !X.daily.test(t)) { if (m <= 20) tier = 'short'; else if (tier === 'long') tier = 'mid'; if (m > 75) { tier = 'mid'; set = m <= 130 ? 2 : m <= 240 ? 3 : m <= 420 ? 4 : 5; } }
      const km = t.match(X.km); if (km && tier !== 'long' && X.foot.test(t)) { tier = 'mid'; const n = parseFloat(km[1].replace(',', '.')); set = n < 4 ? 1 : n < 8 ? 2 : n < 13 ? 3 : n < 20 ? 4 : 5; }
    }
    for (const x of all) if (x[2] === tier && x[0] > near) near = x[0];
    let e = 0, w = 0; for (const [s, , ti, ef, k] of all) if (ti === tier) { const q = k * Math.exp((s - near) / .06); e += q * ef; w += q; }
    if (G && !hard && span(title) && span(title) <= 45 && area !== 'sports') { tier = 'short'; set = span(title) <= 15 ? 2 : span(title) <= 30 ? 3 : 4; }
    if (span(title) && U.isFast(t)) { tier = 'short'; area = 'health'; set = 3; } /* the same reward however long: longer fasting should not pay more */
    return { tier, area, effort: set || Math.min(5, Math.max(1, Math.round(e / w))), sure: max > .4, v };
  }
  async function closest(phrase, list) {
    const v = await embed(phrase), out = [], G = M === 'multi' && grams(phrase);
    for (const q of list) out.push({ q, s: (q.due && now && q.due > now ? -.04 : 0) + dot(v, await embed(q.title)) + (G ? .15 * alike(G, grams(q.title)) : 0) + Math.min(.3, overlap(phrase, q.title) * .12) });
    return out.sort((a, b) => b.s - a.s);
  }

  const TONGUE = D.R('^(?:spanish|french|dutch|english|german|italian|portuguese|japanese|korean|chinese|arabic|russian|turkish|polish|greek|spaans|frans|nederlands|engels|duits|italiaans|portugees|japans|koreaans|chinees|arabisch|russisch|turks|pools|grieks|espagnol|français|néerlandais|anglais|allemand|italien|portugais|japonais|coréen|chinois|arabe|russe|turc|polonais|grec|español|inglés|francés|neerlandés|holandés|alemán|italiano|portugués|japonés|coreano|chino|árabe|ruso|turco|polaco|griego|catalán)$');
  const DUNNO = D.R("^(?:(?:well|euh?|uh+|pues|ben|bah),? )?(?:i (?:really )?(?:don'?t|do not) know|(?:i'?m )?not sure|no idea|(?:dat )?weet ik (?:nog )?niet|ik weet het (?:nog )?niet|geen idee|je (?:ne )?sais pas(?: encore)?|aucune idée|(?:todavía |aún )?no (?:lo )?sé(?: todavía| aún)?|ni idea)(?: yet| nog| encore)?\\s*[.!]*$");
  const NOWGO = D.R("[,;.]?\\s+(?:and |en |et |y )?(?:start|begin|commence|démarre|empieza|empiezo|empezar|inicia|arranca)(?: (?:it|er|ermee|la|lo))?\\s+(?:right now|now|nu|meteen|tout de suite|maintenant|ahora mismo|ahora|ya)\\s*[.!]*$"), PRE = D.R("^(?:do (?:this|it|that)|dit doen|dat doen|faire (?:ça|cela|ceci)|hacer(?:lo| esto| eso))\\s*:\\s*");
  const CMD = /^(start|begin|hervat|ga verder met|ga door met|resume|continue|démarre|démarrer|lance|commence|reprends|relance|empieza|empezar|inicia|iniciar|arranca|reanuda|reanudar|continúa|continuar|sigue con)\b\s*(.*)$|^(pauzeer|pauze|pause|onderbreek|mets en pause|mettre en pause|pausar|pausa|pon en pausa|para(?= (?:el|la|mi) (?:temporizador|cron|reloj|tiempo))|detén|stop|arrête)(?=\s|[.!]|$)\s*(.*)$/i;
  const TIMER = D.R("^(?:met )?(?:(?:de|the|le|la|el|mi|mijn|my|mon|a|een|un) )?(?:timer|temporizador|cronómetro|reloj|chrono|chronomètre|minuteur|klok|clock)\\b(?: (?:voor|van|for|of|pour|para|de|del|du))?");

  /* ---------- lists: "call mom, buy milk and clean the kitchen" ---------- */
  async function pieces(text) {
    const out = P.begin(text.replace(/[’‘]/g, "'")).split(P.split).map(s => s?.trim()).filter(Boolean), res = [];
    for (const p of out) {
      const c = p.split(P.comma).filter(Boolean);
      if (c.length > 1 && c.every(P.isVerb)) { const l = c.pop(), m = l.split(P.and); res.push(...c, ...(m.length === 2 && P.isVerb(m[1]) && P.one(m[0]) ? m : [l])); continue; }
      const m = p.match(P.pair);
      if (m && (P === L.en || P.isVerb(m[1])) && P.isVerb(m[2]) && P.one(m[1]) && m[2].split(' ').length > 1 && !P.purpose(m[1], m[2])) { const [a, b] = await Promise.all([judge(P.strip(m[1])), judge(P.strip(m[2]))]); if (P !== L.en || a.area !== b.area || dot(a.v, b.v) < .22) { res.push(m[1], m[2]); continue; } }
      res.push(p);
    }
    return res.slice(0, 15);
  }

  /* ---------- changing quests you already have (words: edit.js) ---------- */
  const E = g.Edit, finish = r => ({ suggest: [], ...r.o, reply: r.said.join(' '), actions: r.actions, show: r.show });
  /* one change, carried out on these quests: new values per quest, and what to say about it */
  async function carry(e, qs, c, l) {
    const S = E.SAY[l], Y = P.say, T = c.today, res = { said: [], actions: [], show: qs.map(q => q.id), o: {}, done: true }, label = k => P.label(k, T);
    if (e.op === 'remove') { for (const q of qs) res.actions.push({ do: 'remove', id: q.id }); res.said.push(qs.length > 1 ? S.removedN(qs.length) : Y.removed); res.show = []; return res; }
    if (e.op === 'finish') { for (const q of qs) res.actions.push({ do: 'finish', id: q.id, on: e.on || T }); res.said.push(Y.marked); return res; }
    if (e.op === 'fail') { for (const q of qs) res.actions.push({ do: 'fail', id: q.id }); res.said.push(Y.failed(qs[0].title)); return res; }
    if (e.op === 'reopen') { for (const q of qs) res.actions.push({ do: 'reopen', id: q.id }); res.said.push(S.reopened); return res; }
    if (e.op === 'ask') { res.said.push(S.what); return res; }
    const h = e.ch, news = new Set; let goal;
    if (h.goal) { const n = [c.open.find(q => q.tier === 'long' && q.code && same(q.code, h.goal))].filter(Boolean).map(q => ({ q, s: 1 }))[0], near = n || (await closest(h.goal, c.open.filter(q => q.tier === 'long' && !qs.includes(q))))[0]; if (!near || near.s < .4) { res.said.push(S.noGoalFound); return res; } goal = near.q; }
    for (const q of qs) {
      const p = {}, tier = h.tier || q.tier; if (h.tier && h.tier !== q.tier) { p.tier = h.tier; } if (h.tier) news.add(S.tier(h.tier));
      if ('due' in h) { p.due = h.due; news.add(h.due ? S.due(label(h.due)) : S.noDue); }
      if (h.shift) { const [u, n] = h.shift, d = D.D(q.due && q.due > T ? q.due : T); u === 'm' ? d.setMonth(d.getMonth() + n) : d.setDate(d.getDate() + n * (u === 'w' ? 7 : 1)); p.due = D.K(d) < T ? T : D.K(d); news.add(S.due(label(p.due))); }
      let ef = h.effort || (h.effortBy ? Math.min(5, Math.max(1, q.effort + h.effortBy)) : 0); if (h.xp && c.xp) { const row = c.xp[tier]; ef = row.reduce((b, v, i) => Math.abs(v - h.xp) < Math.abs(row[b] - h.xp) ? i : b, 0) + 1; } if (ef) { p.effort = ef; news.add(S.effort(ef)); }
      if (h.area) { p.area = h.area; news.add(S.area(P.areas[h.area])); }
      if (h.title) { p.title = P.title(h.title).slice(0, 140) || q.title; const m = span(p.title); if (m && !(U.isFast(p.title) && m > U.MAXFAST) && tier !== 'long') p.timer = { min: m, split: U.keeps(p.title) }; news.add(S.title(p.title)); }
      if (h.timer === null) { p.timer = null; news.add(S.noTimer); }
      if (h.min) { if (U.isFast(q.title) && h.min > U.MAXFAST) { res.said.push(S.fast); return res; } if (tier === 'long') p.tier = 'mid'; p.timer = { min: h.min, split: h.split ?? q.timer?.split ?? U.keeps(q.title) }; const t = U.swap(q.title, E.dur(h.min, l)); if (t !== q.title) p.title = t; news.add(S.timer(E.dur(h.min, l))); }
      else if ('split' in h && q.timer) { p.timer = { ...q.timer, split: h.split }; news.add(h.split ? S.split : S.whole); }
      if ('goal' in h && q.tier !== 'long') { p.goal = goal ? goal.id : null; news.add(goal ? S.goal(goal.title) : S.noGoal); }
      if (h.skill) { const k = c.skills.find(x => same(x, h.skill)) || cap(h.skill); if (!c.skills.some(x => same(x, k))) res.actions.push({ do: 'skill', name: k, area: q.area }); p.skills = [...new Set([...(q.skills || []), k])]; news.add(S.skill(k)); }
      if ('unskill' in h) { p.skills = h.unskill ? (q.skills || []).filter(x => !same(x, h.unskill)) : []; news.add(S.unskill); }
      if (Object.keys(p).length) res.actions.push({ do: 'change', id: q.id, ...p, told: true });
    }
    if (h.month != null && !('due' in h)) { res.said.push(Y.day(P.month(h.month))); res.o.ask = { id: qs[0].id, month: h.month }; if (news.size) res.said.unshift(S.changed([...news].join(', '))); return res; }
    const keys = Object.keys(h); res.said.push(!news.size ? S.what : keys.length === 1 && h.due ? Y.moved(label(h.due)) : S.changed([...news].join(', '))); return res;
  }
  /* every word of the name is in the title: "the exam" and "Pass my biology exam" */
  const toks = s => s.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '').match(/[\p{L}\p{N}]{3,}/gu) || [], within = (a, b) => { const A = toks(a), B = toks(b); return A.length > 0 && A.every(w => B.some(v => v === w || w.length > 3 && v.length > 3 && (v.startsWith(w) || w.startsWith(v)))); };
  /* every change in the message; the words that are not a change go on to become quests */
  async function edits(text, c, l) {
    const res = { said: [], actions: [], show: [], o: {}, done: false }, rest = [], live = c.open.map(q => ({ ...q })); let last = [...new Set(c.last)].map(i => live.find(q => q.id === i)).filter(Boolean), hits = 0; const said = c.last.length > 0;
    for (const part of E.clauses(text, l)) {
      let e = E.parse(part, l, P, c.today), qs = null;
      if (!e?.ch?.title && e?.op !== 'remove') { const m = part.match(D.R('^(.+?)[,.]?\\s+(?:' + E.and(l) + ')\\s+(.+)$')); if (m && P.isVerb(m[2]) && !E.parse(m[2], l, P, c.today)) { const e1 = E.parse(m[1], l, P, c.today); if (e1 && e1.op !== 'ask') { e = e1; rest.push(m[2]); } } }
      if (!e || e.to.ref === 'name' || l === 'nl') { const m = part.match(D.R('^(.+?)[,.]?\\s+(?:' + E.and(l) + ')\\s+(.+)$')), e2 = m && P.isVerb(m[1]) && !E.parse(m[1], l, P, c.today) && E.parse(m[2], l, P, c.today); if (e2 && e2.to.firm && e2.op !== 'ask') { rest.push(m[1]); e = e2; } }
      if (!e) { rest.push(part); continue; }
      const pool = e.op === 'reopen' ? c.closed || [] : live, newest = pool.slice().sort((a, b) => (e.op === 'reopen' ? b.closed - a.closed : b.created - a.created))[0], prev = e.op === 'reopen' ? (c.last.map(i => pool.find(q => q.id === i)).filter(Boolean)) : last, r = e.to.ref;
      if (r === 'code') { const q = pool.find(q => q.code === e.to.code) ; if (!q) return { ...res, said: [...res.said, E.SAY[l].noFind], done: true }; qs = [q]; }
      else if (r === 'every') { if (e.op === 'remove') return { ...res, said: [E.SAY[l].every], done: true }; rest.push(part); continue; }
      if (r === 'code') { /* found above */ }
      else if (r === 'here') { if (!prev.length || !said) { rest.push(part); continue; } qs = [prev[prev.length - 1]]; }
      else if (r === 'all') qs = prev.length ? prev : newest ? [newest] : [];
      else if (r === 'nth') qs = prev[e.to.n] ? [prev[e.to.n]] : [];
      else if (r === 'name') {
        const near = (await closest(e.to.name, pool)).map(x => ({ ...x, s: x.s + (within(e.to.name, x.q.title) ? .25 : 0) })).sort((a, b) => b.s - a.s), min = e.strict ? .7 : e.op === 'remove' || e.loose && !e.ch?.due ? .62 : .57, ok = near.filter(x => x.s > min);
        if (ok.length > 1 && ok[0].s - ok[1].s < .05 && !same(ok[0].q.title, e.to.name)) { const show = ok.slice(0, 4).map(x => x.q.id); return { ...res, said: [...res.said, P.say.which], show, o: { ask: { edit: { op: e.op, ch: e.ch }, ids: show } }, done: true }; }
        qs = ok.length ? [ok[0].q] : null; if (!qs) { const n = g.Names.hear(e.to.name, pool.map(q => q.code).filter(Boolean)); if (n) qs = [pool.find(q => q.code === n)]; } if (!qs) { if (e.to.firm || e.sure) return { ...res, said: [...res.said, E.SAY[l].noFind], done: true }; rest.push(part); continue; }
      } else { const m = r === 'it' || r === 'last' || r === 'none' ? prev[prev.length - 1] || newest : null; if (!m && !e.to.firm) { rest.push(part); continue; } qs = m ? [m] : []; }
      if (!qs.length) return { ...res, said: [...res.said, live.length ? E.SAY[l].noFind : E.SAY[l].none], done: true };
      const got = await carry(e, qs, c, l); hits++; res.said.push(...got.said); res.actions.push(...got.actions); res.show.push(...got.show); Object.assign(res.o, got.o); last = e.op === 'remove' ? [] : qs; for (const a of got.actions) if (a.do === 'change') Object.assign(live.find(q => q.id === a.id) || {}, a); else if (a.do === 'remove') live.splice(live.findIndex(q => q.id === a.id), 1);
    }
    if (!hits) return null; res.said = [...new Set(res.said)]; res.show = [...new Set(res.show)]; res.rest = rest.join('\n'); res.done = !rest.length; return res;
  }

  /* ---------- one message in, actions out ---------- */
  const pick = l => l[Math.floor(Math.random() * l.length)], out = (reply, o) => ({ reply, actions: [], suggest: [], show: [], ...o });
  async function think(text, c) {
    text = text.replace(/[’‘]/g, "'").trim(); P = L[detect(text, c.lang || 'en')]; const Y = P.say, label = P.label;
    if (hits(CRISIS, text)) return out(Y.crisis, { calm: true });
    if (hits(HARM, text)) return out(Y.harm, { calm: true });
    if ((hits(UNSAFE, text) || LONGFAST(text)) && !FAITH.test(text)) return out(Y.unsafe, { calm: true });
    /* settings come first: they need no model, so they answer at once */
    const tongue = P.locale.slice(0, 2), wish = g.Setup.parse(text, tongue, c.themes); if (wish) { const [reply, actions] = g.Setup.answer(wish, c, tongue); return out(reply, { actions, calm: true }); }
    await start(P.locale.slice(0, 2)); M = P.model; text = P.begin(text).trim(); const T = now = c.today, open = c.open, longs = open.filter(q => q.tier === 'long'), low = text.toLowerCase(), byId = id => open.find(q => q.id === id);

    /* "which one do you mean?" after a change */
    const code = P.locale.slice(0, 2); let early = null; E.use([...c.open, ...(c.closed || [])].map(q => q.code).filter(Boolean));
    if (c.ask?.edit) { const ids = c.ask.ids.map(i => open.find(q => q.id === i) || (c.closed || []).find(q => q.id === i)).filter(Boolean), t = E.pick(text, code); let q = t.ref === 'nth' ? ids[t.n] : null; if (!q && t.ref === 'name') { const l = await closest(t.name, ids); if (l[0]?.s > .5) q = l[0].q; } if (!q && t.ref === 'code') q = ids.find(x => x.code === t.code); if (!q && t.ref === 'all') return finish(await carry(c.ask.edit, ids, c, code)); if (q) return finish(await carry(c.ask.edit, [q], c, code)); }
    /* answering "When is it?" */
    if (c.ask) { const w = P.when(text, T), rest = w.rest.toLowerCase().replace(/[.,!?]/g, '').trim(), q = byId(c.ask.id), bare = P.bareDay(text);
      if (q && c.ask.month != null && bare) { const y = +T.slice(0, 4); let k = D.real(y, c.ask.month, +bare); if (k && k < T) k = D.real(y + 1, c.ask.month, +bare); if (k) return out(Y.set(label(k, T)), { actions: [{ do: 'change', id: q.id, due: k }] }); }
      if (q && P.onlyDate(rest) && (w.date || w.month != null)) { if (w.date) return out(Y.set(label(w.date, T)), { actions: [{ do: 'change', id: q.id, due: w.date }] }); return out(Y.day(P.month(w.month)), { ask: { id: q.id, month: w.month } }); }
      if (q && P.noDate(low)) return out(Y.noDate); }
    if (!c.ask && DUNNO.test(low)) return out(Y.noDate);
    early = await edits(text, c, code); if (early?.done) return finish(early); if (early) text = early.rest;
    if (P.thanks.test(low)) return out(Y.thanks); if (P.hi.test(low)) return out(Y.hi); if (P.ok.test(low)) return out(Y.ok);
    /* "start studying", "pause the timer" */
    { const q = open.find(q => q.code && D.R('\\b' + q.code + '\\b').test(text)); if (q && CMD.test(text)) text = text.replace(D.R('\\b' + q.code + '\\b'), () => U.core(q.title)); }
    let auto = false; { const k = text.replace(NOWGO, ''); if (k !== text && U.find(k, true)) { text = k; auto = true; } } const cmd = text.match(CMD); if (cmd) { const go = !!cmd[1], obj = (cmd[1] ? cmd[2] : cmd[4] ?? '').replace(TIMER, '').replace(/[.!]+$/, '').trim(), named = TIMER.test(cmd[1] ? cmd[2] : cmd[4] ?? ''), timed = open.filter(q => q.timer), on = timed.filter(q => q.run?.at);
      if (!cmd[3] || !/^(?:stop|arr)/i.test(cmd[3]) || !obj || named) {
        let l = obj ? (await closest(U.core(obj), timed.map(q => ({ ...q, title: U.core(q.title) })))).filter(x => x.s > .6).map(x => byId(x.q.id)).slice(0, 1) : go ? timed.filter(q => !q.run?.at && c.last.includes(q.id)) : on; if (!l.length && !obj && go) l = timed.filter(q => !q.run?.at && q.run?.ms); if (!l.length && !obj && go) l = timed.filter(q => !q.run?.at);
        if (l.length === 1) { const q = l[0]; if (go) return out(q.run?.at ? Y.runs : Y.started, { actions: q.run?.at ? [] : [{ do: 'start', id: q.id }], show: [q.id] }); if (!q.run?.at) return out(Y.idle, { show: [q.id] }); return q.timer.split ? out(Y.paused, { actions: [{ do: 'pause', id: q.id }], show: [q.id] }) : out(Y.whole, { show: [q.id] }); }
        if (l.length > 1) return out(Y.which, { show: l.slice(0, 5).map(q => q.id) });
        if (!obj && (named || !go)) return out(go ? Y.noTimer : Y.idle);
        if (go && obj && U.find(obj, true)) { text = obj; auto = true; }
      } }
    if (P.ideasQ.test(low)) { const lp = c.lifepath, quiet = AREA.slice().sort((a, b) => (lp[a].xp14 - lp[b].xp14) || ((lp[b].last ?? 99) - (lp[a].last ?? 99)) || Math.random() - .5).slice(0, 3), some = Object.values(lp).some(x => x.xp14); return out(some ? Y.quiet(P.areas[quiet[0]], P.areas[quiet[1]]) : Y.fresh, { suggest: quiet.map(a => pick(P.ideas[a])) }); }
    if (P.listQ.test(low)) { const l = open.filter(q => P.listLong.test(low) ? q.tier === 'long' : !P.listToday.test(low) || q.due && q.due <= T).slice(0, 8); return out(l.length ? (l.length === 1 ? Y.open1 : Y.open) : Y.open0, { show: l.map(q => q.id) }); }
    if (P.howQ.test(low)) { const l = AREA.filter(a => c.lifepath[a].xp14).sort((a, b) => c.lifepath[b].xp14 - c.lifepath[a].xp14); return out(l.length ? Y.how(P.areas[l[0]], c.lifepath[l[0]].xp14) : Y.how0); }

    const actions = early?.actions || [], show = early?.show || [], suggest = [], said = early?.said || [], made = []; let ask = null, about = null, n = 0;
    const parts = await pieces(text), solo = parts.length === 1, last = c.last.map(byId).filter(Boolean);
    for (const part of parts) {
      const w = P.when(part, T), s = P.task(w.rest).replace(PRE, ''), raw = P.raw(w.rest); let m;

      if (m = P.failed(raw)) { const near = await closest(m.obj && !m.itStart ? m.obj : P.pass, longs), hit = near[0]; if (hit && (near.length === 1 && hit.s > .25 || hit.s > .45 || m.it && near.length === 1)) { actions.push({ do: 'fail', id: hit.q.id }); said.push(Y.failed(hit.q.title)); continue; } if (solo) return out(longs.length ? Y.which : Y.noGoal, { show: longs.slice(0, 4).map(q => q.id) }); }
      if (solo && P.feels.test(raw)) return out(Y.feels, { suggest: Y.gentle });
      if (solo && (m = P.didnt(raw)) != null) { const l = m ? (await closest(m, open)).filter(x => x.s > .55).slice(0, 1) : []; return out(l.length ? Y.stays : Y.later, { show: l.map(x => x.q.id) }); }

      const back = P.when(part, T, true), d = P.done(raw, back.rest);
      if (d) {
        const on = back.date && back.date <= T ? back.date : T; let hit = null;
        if (d.noun) { const day = open.filter(q => q.tier !== 'long' && q.due && q.due <= T), l = d.passed && longs.length ? longs : last.length ? last : day.length ? day : open; if (l.length === 1) hit = l[0]; else if (solo) return out(l.length ? Y.which : Y.logWhat, { show: l.slice(0, 5).map(q => q.id) }); else continue; }
        else {
          const near = await closest(d.phrase, open), ok = near.filter(x => x.s > (x.q.tier === 'long' ? (d.res ? .4 : .86) : d.end ? .5 : .6) && (!d.res || x.q.tier === 'long' || x.s > .8));
          if (ok.length > 1 && ok[0].s - ok[1].s < .05 && solo) return out(Y.which, { show: ok.slice(0, 4).map(x => x.q.id) }); if (ok.length) hit = ok[0].q;
          if (!hit) { const j = await judge(d.title, c.fixed); actions.push({ do: 'add', ref: 'n' + n, title: d.title, tier: j.tier === 'long' && !d.res ? 'mid' : j.tier, area: j.area, effort: j.effort, due: null, goal: await goalFor(d.title, j, longs), skills: await skillsFor(d.title, j, c.skills), doneOn: on }); n++; said.push(Y.logged); continue; }
        }
        actions.push({ do: 'finish', id: hit.id, on }); said.push(Y.marked); continue;
      }

      if (m = P.remove(s)) { if (m.it && last.length) { actions.push({ do: 'remove', id: last[0].id }); said.push(Y.removed); continue; } const near = m.it ? [] : await closest(m.obj, open); if (near[0]?.s > .6) { actions.push({ do: 'remove', id: near[0].q.id }); said.push(Y.removed); continue; } if (m.sure && solo) return out(Y.noFind); }
      if ((m = P.move(s)) && (w.date || m.soft)) { const near = m.it ? last.map(q => ({ q, s: 1 })) : await closest(m.obj, open); if (near[0]?.s > .5) { const k = w.date || D.add(T, 1); actions.push({ do: 'change', id: near[0].q.id, due: k }); said.push(Y.moved(label(k, T))); continue; } }
      if (w.date && (m = P.isOn(s))) { const near = await closest(m, longs); if (near[0]?.s > .4 || near.length === 1 && near[0].s > .25) { actions.push({ do: 'change', id: near[0].q.id, due: w.date }); said.push(Y.setQ(near[0].q.title, label(w.date, T))); continue; } }

      const sk = P.skill(s); if (sk) { const j = await judge(P.practise(sk)), k = c.skills.find(x => same(x, sk)); if (TONGUE.test(sk)) j.area = 'education'; actions.push({ do: 'skill', name: sk, area: j.area }); said.push(k ? Y.skillOld(k) : Y.skill(cap(sk))); suggest.push(...await steps(CRAFTS, P.skills, P.moreSkill, sk, sk)); about = { skill: cap(sk) }; continue; }
      if (P.question(part, w.rest)) { if (solo) return out(Y.question); continue; }

      /* a new quest */
      const title = P.title(s).slice(0, 140); if ((title.match(/\p{L}/gu) || []).length < 2) { if (solo) return out(Y.tell); continue; }
      const dup = open.find(q => same(q.title, title)); if (dup) { show.push(dup.id); said.push(w.date && w.date !== dup.due ? Y.dupMoved(label(w.date, T)) : Y.dup); if (w.date && w.date !== dup.due) actions.push({ do: 'change', id: dup.id, due: w.date }); continue; }
      const min = span(title); if (min > U.MAXFAST && U.isFast(title) && !FAITH.test(text)) return out(Y.unsafe, { calm: true });
      const j = await judge(title, c.fixed), ref = 'n' + n++, timer = min && j.tier !== 'long' ? { min, split: U.keeps(title) } : null, due = w.date && w.date >= T ? w.date : j.tier === 'short' && w.month == null ? T : null, hint = c.hint || {}, goal = j.tier === 'long' ? null : hint.goal && longs.some(q => q.id === hint.goal) ? hint.goal : await goalFor(title, j, longs);
      const skills = await skillsFor(title, j, c.skills); if (hint.skill && c.skills.some(x => same(x, hint.skill)) && !skills.some(x => same(x, hint.skill))) skills.unshift(hint.skill);
      actions.push({ do: 'add', ref, title, tier: j.tier, area: j.area, effort: j.effort, due, goal, skills: skills.slice(0, 2), doneOn: null, ...(timer && { timer }), ...(timer && auto && { go: true }) }); made.push({ title, j, due, month: w.month, goal, ref, timer });
    }

    /* a new goal picks up open quests that already help with it, then those typed in the same message */
    const fresh = made.filter(x => x.j.tier === 'long'), asGoal = f => ({ id: f.ref, title: f.title, area: f.j.area }); let linked = 0;
    for (const f of fresh.slice(0, 3)) for (const q of open.slice(0, 40)) if (q.tier !== 'long' && !q.parent && await goalFor(q.title, { area: q.area }, [asGoal(f)])) { actions.push({ do: 'change', id: q.id, goal: f.ref, quiet: true }); q.parent = f.ref; linked++; }
    if (fresh.length) for (const x of made) if (x.j.tier !== 'long' && !x.goal) { const g0 = await goalFor(x.title, x.j, fresh.map(asGoal)); if (g0) actions.find(a => a.ref === x.ref).goal = g0; }
    const goalName = made.map(x => longs.find(q => q.id === x.goal)?.title).find(Boolean);
    if (made.length === 1) { const x = made[0];
      if (x.j.tier === 'long') { ask = x.due ? null : { ref: x.ref, month: x.month }; said.push(Y.long + (x.due ? '' : ' ' + (x.month != null ? Y.day(P.month(x.month)) : P.event.test(x.title) ? Y.when : Y.reach))); suggest.push(...await steps(GOALS, P.steps, P.moreGoal(x.title), x.title, P.topic(x.title))); about = { ref: x.ref }; }
      else said.push(!x.j.sure ? Y.unsure : (x.due ? Y.addedFor(label(x.due, T)) : Y.added) + (goalName ? ' ' + Y.helps(goalName) : '')); }
    else if (made.length) { said.push(Y.addedN(made.length) + (goalName ? ' ' + Y.helpsSome(goalName) : '')); const f = fresh.find(x => !x.due); if (f) { ask = { ref: f.ref, month: f.month }; said.push(Y.whenIs(f.title)); } }
    if (made.length === 1 && made[0].timer) said.push(auto ? Y.started : Y.timer(U.isFast(made[0].title) ? 'fast' : made[0].timer.split)); else if (made.some(x => x.timer)) said.push(Y.timers);
    if (linked) said.push(Y.linked(linked));
    if (!actions.length && !show.length) return out(Y.tell);
    let uniq = [...new Set(said)]; if (uniq.includes(Y.marked)) uniq = uniq.filter(x => x !== Y.logged); return { reply: uniq.slice(0, 4).join(' '), actions, suggest: suggest.slice(0, 3), show, ask, about };
  }
  async function goalFor(title, j, longs) { let best = null, top = 0; const v = j.v || await embed(title); for (const q of longs) { const s = dot(v, await embed(q.title)) + Math.min(.4, overlap(title, q.title) * .2) + (q.area === j.area ? .1 : -.05); if (s > top) { top = s; best = q; } } return top > .52 ? best.id : null; }
  async function skillsFor(title, j, skills) { const v = j.v || await embed(title), r = []; for (const n of skills) { const s = Math.max(dot(v, await embed(n)), dot(v, await embed(P.practise(n.toLowerCase())))) + (overlap(title, n) ? .35 : 0); if (s > (M === 'multi' ? .56 : .47)) r.push([s, n]); } return r.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]); }
  g.Brain = { gate: null, ready: {}, start, think, detect, use(l) { P = L[l]; M = P.model; }, judge: t => judge(t), embed };
})(window);
