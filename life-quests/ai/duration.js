/* Finds how long a task takes ("8-hour shift", "16u vasten", "une demi-heure") and leaves clock times alone ("tandarts om 15u"). */
window.Duration = (() => {
  const { R } = Days;
  const W = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twenty: 20, thirty: 30, forty: 40, een: 1, één: 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, negen: 9, tien: 10, twaalf: 12, vijftien: 15, twintig: 20, dertig: 30, veertig: 40, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12, quinze: 15, vingt: 20, trente: 30, quarante: 40, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, noventa: 90 };
  const num = x => W[x.toLowerCase()] ?? parseFloat(x.replace(',', '.')), N = '(\\d+(?:[.,]\\d+)?|' + Object.keys(W).join('|') + ')';
  const H = '(?:hours?|hrs?|h|uurtjes?|uur|uren|u|heures?|horas?|horitas?)', M = '(?:minuutjes?|minuten|minuut|minutes?|minutos?|minutitos?|mins?|min\\.?)';
  const re = {
    range: R("\\b(?:van|from|de|desde|tussen|between|entre)\\s+(\\d{1,2})(?:\\s*[:hu.]\\s*(\\d\\d))?\\s*(uur|u|h|am|pm|heures)?\\s*(?:tot|to|till|until|-|à|a|hasta|en|and|et|y)\\s+(\\d{1,2})(?:\\s*[:hu.]\\s*(\\d\\d))?\\s*(uur|u|h|am|pm|heures)?\\b"),
    both: R('\\b(\\d{1,2})\\s*' + H + '\\s*(?:en|and|et)?\\s*(\\d{1,2})(?:\\s*' + M + ')?(?![\\d:])(?=\\s|$|[,.])'),
    andHalf: R("\\b" + N + "\\s*(?:(?:en|and) (?:een|a) (?:half|halve) " + H + "|heures? et demie|horas? y media)\\b"), hourHalf: R('\\b(?:anderhalf uur(?:tje)?|(?:an|one) hour and a half|(?:one and )?a half hours|une heure et demie|(?:una )?hora y media)\\b'),
    half: R("\\b(?:(?:een )?half ?uur(?:tje)?|half an hour|(?:a )?half[- ]hour|(?:une )?demi-heure|media hora|media horita)\\b"), q3: R("\\b(?:drie kwartier|three quarters of an hour|trois quarts d'heure|tres cuartos de hora)\\b"), q1: R("\\b(?:(?:een )?kwartier(?:tje)?|(?:a )?quarter of an hour|(?:un )?quart d'heure|(?:un )?cuarto de hora)\\b"),
    hours: R('\\b' + N + '(\\s*-?\\s*)' + H + '\\b'), mins: R('\\b' + N + '\\s*-?\\s*' + M + '(?=\\s|$|[,.;:!)-])'),
    clock: R("(?:^|\\s)(?:om|rond|vanaf|tegen|vóór|voor|tot|na|sinds|at|by|around|before|after|since|until|till|à|vers|avant|après|dès|jusqu'à|over|binnen|in|within|dans|elke|iedere|om de|every|toutes les|chaque|a las?|sobre las?|antes de las?|después de las?|hasta las?|desde las?|dentro de|cada)\\s+$"), away: R('(?:^|\\s)(?:over|binnen|within|dans|elke|iedere|om de|every|toutes les|dentro de|cada)\\s+$'), long: R('^\\s*(?:lang|long|durant|pendant|durante)\\b'),
    active: R("\\b(?:shift|dienst|service|garde|poste|werkdag|werken|werk|work|working|travail|travailler|vasten|fast|fasting|jeûne|jeûner|slapen|slaap|sleep|sleeping|dormir|sommeil|lang|studie|study|étude|turno|guardia|jornada|trabajar|trabajo|ayunar|ayuno|dormir|sueño|estudiar|estudio)\\b"),
    fast: R("\\b(?:fasting|fast(?=\\s+(?:for|\\d|until|till|a day))|(?:hours?|hrs?|\\dh)(?:[- ]long)? fast|\\d+h fast|(?:gaan )?vasten|vast(?=en)|nuchter(?: blijven)?|jeûner?|jeûne|à jeun|(?:niets?|zonder(?: te)?) eten|without (?:food|eating)|(?:rien|sans) manger|ayunar|ayuno|en ayunas|sin comer|no comer nada)\\b"),
    whole: R("\\b(?:slapen|slaap|sleep|sleeping|dormir|without|no (?:phone|screens?|sugar|smoking|social media|talking|snacks?)|zonder|geen (?:gsm|telefoon|scherm|schermen|suiker|sociale media|snacks?|sigaretten?)|niet (?:roken|snoepen|praten|drinken|scrollen)|sans|pas de|ne pas|sin (?:móvil|teléfono|pantallas?|azúcar|fumar|redes sociales|hablar|picar)|no (?:fumar|picar|hablar)|silencio|stilte|silence|offline|digital detox)\\b")
  };
  const ok = m => m >= 1 && m <= 1440 ? Math.round(m) : 0;
  /* minutes, or 0. verb: the title starts with something you do, so "werken 8 uur" is a duration */
  function find(t, verb) {
    t = t.toLowerCase().replace(/[’‘]/g, "'"); let m;
    if (m = t.match(re.range)) { const marked = m[2] || m[3] || m[5] || m[6]; if (marked) { let a = +m[1] * 60 + +(m[2] || 0), b = +m[4] * 60 + +(m[5] || 0); if (m[3] === 'pm' && m[1] < 12) a += 720; if (m[6] === 'pm' && m[4] < 12) b += 720; if (b <= a) b += b + 720 > a && +m[4] <= 12 && !/am/.test(m[6] || '') && +m[1] <= 12 ? 720 : 1440; if (a < 1441 && b - a <= 960) return ok(b - a); } }
    if (re.hourHalf.test(t)) return 90; if (m = t.match(re.andHalf)) return ok(num(m[1]) * 60 + 30);
    if (re.q3.test(t)) return 45; if (re.q1.test(t)) return 15; if (re.half.test(t)) return 30;
    const clock = (i, n, end, gap) => { const pre = t.slice(0, i); if (re.long.test(t.slice(end))) return false; if (re.clock.test(pre)) return true; return n >= 7 && !t.slice(end).trim() && pre.trim() && !verb && !re.active.test(t); };
    if ((m = t.match(re.both)) && +m[2] < 60 && !clock(m.index, +m[1], m.index + m[0].length)) return ok(+m[1] * 60 + +m[2]);
    if ((m = t.match(re.hours)) && !clock(m.index, num(m[1]), m.index + m[0].length)) return ok(num(m[1]) * 60);
    if ((m = t.match(re.mins)) && !/^(?:a|an|een|één|une?)$/.test(m[1]) && !re.away.test(t.slice(0, m.index))) return ok(num(m[1]));
    return 0;
  }
  /* the activity without its duration: "30 min studeren" becomes "studeren" */
  const core = t => { let s = t; for (const k of ['range', 'hourHalf', 'andHalf', 'q3', 'q1', 'half', 'both', 'hours', 'mins']) if (re[k].test(s)) { s = s.replace(re[k], ' '); break; } s = s.replace(/\s+/g, ' ').trim().replace(R("^(?:een |a |an |une? )?(?:lange?|long|durant|pendant|of|de|d'|for|voor|à|durante)\\s+"), '').replace(R("\\s+(?:for|voor|pendant|durant|van|de|gedurende|lang|durante|por)$"), '').trim(); return s.length > 2 ? s : t; };
  /* the same title with another duration: "30 min studeren" becomes "45 min studeren" */
  const swap = (t, to) => { for (const k of ['hourHalf', 'andHalf', 'q3', 'q1', 'half', 'both', 'hours', 'mins']) { const m = t.match(re[k]); if (m) return t.replace(m[0], to); } return t; };
  const isFast = t => re.fast.test(t.toLowerCase());
  return { find, swap, core, isFast, MAXFAST: 960, /* a pause keeps the progress, unless stopping halfway defeats the purpose */ keeps: t => !isFast(t) && !re.whole.test(t.toLowerCase()) };
})();
