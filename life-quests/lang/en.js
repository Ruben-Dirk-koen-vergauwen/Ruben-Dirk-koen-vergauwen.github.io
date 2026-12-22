/* English: how people word things, and what the app answers. */
(function (g) {
  const D0 = g.Days, { pad, K, D, add, real } = D0; let verbs = new Set();
  const MON = 'january february march april may june july august september october november december'.split(' '), DAY = 'sunday monday tuesday wednesday thursday friday saturday'.split(' ');
  const mre = '(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\\.?', pre = '(?:(?:by|before|on|until|till|due|for|from|in)\\s+)?(?:the\\s+)?';
  const NUM = D0.NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, few: 3 };
  const monthOf = s => MON.findIndex(m => m.startsWith(s.slice(0, 3).toLowerCase()));
  function when(text, today, past) {
    let date = null, month = null, s = ' ' + text + ' ';
    const y = +today.slice(0, 4), fit = (m, d, yr) => { let k = real(yr || y, m, d); if (k && !yr) { if (!past && k < today) k = real(y + 1, m, d); if (past && k > today) k = real(y - 1, m, d); } return k; };
    const eat = (re, f) => { if (date) return; const m = s.match(re); if (!m) return; const k = f(m); if (k) { date = k; s = s.replace(m[0], ' '); } };
    eat(/\b(?:by|before|on)?\s*(\d{4})-(\d\d)-(\d\d)\b/, m => real(+m[1], m[2] - 1, +m[3]));
    eat(new RegExp('\\b' + pre + '(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?' + mre + '(?:,?\\s+(\\d{4}))?\\b', 'i'), m => fit(monthOf(m[2]), +m[1], +m[3]));
    eat(new RegExp('\\b' + pre + mre + '\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b(?!\\s*(?:km|k|pages|min|hours|euros?|books))', 'i'), m => fit(monthOf(m[1]), +m[2], +m[3]));
    eat(/\b(?:by|before|on|due|until)?\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/i, m => { const us = /^en-US/.test(navigator.language || ''); let d = +m[1], mo = +m[2]; if (us && d <= 12 || mo > 12) [d, mo] = [mo, d]; if (!m[3] && !/by|before|on|due|until/i.test(m[0]) && d < 5 && mo < 6) return null; return fit(mo - 1, d, m[3] ? +(m[3].length === 2 ? '20' + m[3] : m[3]) : 0); });
    /* "10 days from now", "two weeks from Friday", "in a week and a half" */
    const C = D0.COUNT.en, cnt = '(?:about |around |exactly |another |the next )?(' + C.re + ')', unit = "\\s+(?:more\\s+)?(day|week|month|year|fortnight)s?'?", dayNo = w => DAY.indexOf(w.toLowerCase()), un = (u, n) => u[0].toLowerCase() === 'f' ? ['w', 2 * n] : [u[0].toLowerCase(), n];
    if (!past) {
      eat(new RegExp('\\b(?:in |by |on |for |due |within )?' + cnt + unit + '\\s+(?:from|after|starting(?: from)?)\\s+(?:(now|today|tonight)|(tomorrow)|(?:this |next |the coming )?(' + DAY.join('|') + ')|the (day after tomorrow))\\b', 'i'), m => { const [u, n] = un(m[2], C.num(m[1])), b = m[4] ? add(today, 1) : m[6] ? add(today, 2) : m[5] ? add(today, (dayNo(m[5]) - D(today).getDay() + 7) % 7 || 7) : today; return D0.later(b, n, u); });
      eat(new RegExp('\\b(?:in|within|after)\\s+(?:a|one)\\s+(week|month|year) and a half\\b', 'i'), m => m[1][0].toLowerCase() === 'w' ? add(today, 11) : D0.later(today, m[1][0].toLowerCase() === 'm' ? 45 : 18, m[1][0].toLowerCase() === 'm' ? 'd' : 'm')); eat(/\b(?:in|within) (?:half a|a half) year\b/i, () => D0.later(today, 6, 'm'));
      eat(new RegExp('\\b(?:in|within)\\s+' + cnt + unit + "(?:\\s+time)?\\b(?!\\s+(?:of|a|per)\\b)", 'i'), m => { const [u, n] = un(m[2], C.num(m[1])); return D0.later(today, n, u); });
      eat(new RegExp('\\b' + cnt + unit + '\\s+(?:hence|ahead|out)\\b', 'i'), m => { const [u, n] = un(m[2], C.num(m[1])); return D0.later(today, n, u); });
      eat(new RegExp('\\ba week (?:from |on )?(' + DAY.join('|') + ')\\b|\\b(' + DAY.join('|') + ') week\\b', 'i'), m => add(today, ((dayNo(m[1] || m[2]) - D(today).getDay() + 7) % 7 || 7) + 7)); eat(/\ba week (?:from )?tomorrow\b|\btomorrow week\b/i, () => add(today, 8));
    }
    eat(/\b(?:by |before |for |until )?(?:the )?day after tomorrow\b/i, () => add(today, 2)); eat(/\b(?:by |before |for |until )?(?:tomorrow|tmrw|tmr|tomorow|tommorow|tommorrow)(?: (?:morning|afternoon|evening|night))?\b/i, () => add(today, 1));
    eat(/\b(?:the )?day before yesterday\b/i, () => add(today, -2)); eat(/\b(?:yesterday(?: (?:morning|afternoon|evening|night))?|last night)\b/i, () => add(today, -1));
    eat(/\b(?:by |before |for )?(?:today|tonight|this (?:morning|afternoon|evening)|(?:the )?end of (?:the )?day)\b/i, () => today);
    eat(/\b(?:with)?in (?:the next )?(a|an|one|two|three|four|five|six|seven|eight|nine|ten|\d{1,3})(?: couple of| few)? (day|week|month|year)s?\b(?! time)/i, m => { const n = NUM[m[1].toLowerCase()] || +m[1], d = D(today); m[2][0] === 'd' ? d.setDate(d.getDate() + n) : m[2][0] === 'w' ? d.setDate(d.getDate() + 7 * n) : m[2][0] === 'm' ? d.setMonth(d.getMonth() + n) : d.setFullYear(d.getFullYear() + n); return K(d); });
    eat(/\b(\d{1,2}|a|one|two|three|four|five|six) (day|week)s? ago\b/i, m => add(today, -(NUM[m[1].toLowerCase()] || +m[1]) * (m[2][0].toLowerCase() === 'w' ? 7 : 1)));
    const dw = D(today).getDay();
    eat(/\b(?:by |before |on |until |for |due )?(this |next |last |the |coming )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)s?(?: (?:morning|afternoon|evening|night))?\b/i, m => { const t = DAY.indexOf(m[2].toLowerCase()), w = (m[1] || '').trim().toLowerCase(); if (past || w === 'last') return add(today, -((dw - t + 7) % 7 || (w === 'last' ? 7 : 0))); let n = (t - dw + 7) % 7; if (w === 'next') { if (!n) n = 7; else if ((dw + 6) % 7 + n <= 6) n += 7; } return add(today, n); });
    eat(/\b(?:by |before |for )?(?:the |this |next )?weekend\b/i, m => { const n = (6 - dw + 7) % 7; return add(today, dw === 0 ? (/next/i.test(m[0]) ? 6 : 0) : n + (/next/i.test(m[0]) && n < 6 ? 7 : 0)); });
    eat(/\b(?:by |before |for )?(?:the )?end of (?:the |this )?(week|month|year)\b/i, m => { if (/week/i.test(m[1])) return add(today, (7 - dw) % 7); const d = D(today); return /month/i.test(m[1]) ? K(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)) : y + '-12-31'; });
    eat(/\b(?:by |for )?next (week|month|year)\b/i, m => { const d = D(today), c = m[1][0].toLowerCase(); c === 'w' ? d.setDate(d.getDate() + 7) : c === 'm' ? d.setMonth(d.getMonth() + 1) : d.setFullYear(d.getFullYear() + 1); return K(d); });
    eat(/\b(?:sometime )?this week\b/i, () => past ? null : add(today, (7 - dw) % 7)); eat(/\bthis month\b/i, () => { const d = D(today); return past ? null : K(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)); }); eat(/\bthis year\b/i, () => past ? null : y + '-12-31');
    if (!date) { const m = s.match(new RegExp('\\b(?:in|by|before|this|next)\\s+' + mre + '(?=[\\s,.!?])', 'i')); if (m) { month = monthOf(m[1]); s = s.replace(m[0], ' '); } }
    return { date, month, rest: s.replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').trim() };
  }


  const LEAD = /^(?:(?:ok|okay|so|hey|hi|hello|well|and|also|then|please|plus|next|first|btw|oh|but|yes|yeah|maybe|today|tonight|,|-|\*|•|\d{1,2}[.)])\s+|(?:i|we)\s+(?:(?:also|really|still|just|now|probably|actually)\s+)*(?:want(?:ed)?(?:\s+to|(?=\s+an?\s))|wanna|need(?:\s+to)?|have to|gotta|got to|should|must|would like to|would love to|will|shall|plan to|plan on|hope to|aim to|intend to|try to|have got to)\s+|(?:i|we)(?:'m| am|m|'re| are)\s+(?:(?:also|really|still|just)\s+)?(?:going to|gonna|planning to|planning on|hoping to|trying to|about to|supposed to)\s+|(?:i|we)'(?:d|ll|ve)\s+(?:(?:really|also)\s+)?(?:(?:like|love|got|have) to\s+)?|id like to\s+|let'?s\s+|let me\s+|(?:can|could|would) you\s+(?:please\s+)?|(?:please\s+)?(?:remind me(?: to| about)?|don'?t (?:let me )?forget to|remember to|help me(?: to)?)\s+|(?:add|create|make|set up)\s+(?:a |an |me a |new )*(?:new )?(?:quest|goal|task)s?(?: to| for|:| called| named)?\s+|add:?\s+(?=[a-z]+ (?:the|a|my|to)\b)|(?:my |new |long[- ]term |short[- ]term )*(?:goal|quest|task|todo|to do|to-do)\s*(?:is to|is|:)\s*|time to\s+|gonna\s+|wanna\s+|gotta\s+|need to\s+|have to\s+|want to\s+|to\s+)/i;
  const strip = s => { let p; do { p = s; s = s.replace(LEAD, ''); } while (s !== p); const ad = s.match(/^add\s+(([a-z]+)\s.+)$/i); if (ad && verbs.has(ad[2].toLowerCase())) s = ad[1]; return s.trim(); };
  const tidy = s => { s = s.replace(/[“”"]/g, '').replace(/\(([^()]*)\)/g, '$1').replace(/\s+(?:please|pls|thanks|thank you|asap|as well|too|again)?[\s.,!?;:]*$/i, '').replace(/[\s.,!?;:]+$/, '').replace(/\s+(?:by|on|before|at|in|until|for|due|and|to|the)$/i, '').replace(/^[\s.,!?;:-]+/, '').replace(/\s+/g, ' ').replace(/\bi\b/g, 'I').replace(/\b(?:spanish|french|dutch|german|english|italian|portuguese|japanese|korean|chinese|arabic|russian|turkish|polish)\b/g, w => w[0].toUpperCase() + w.slice(1)).trim(); return s ? s[0].toUpperCase() + s.slice(1) : ''; };
  const PAST = { went: 'go', ran: 'run', did: 'do', bought: 'buy', made: 'make', wrote: 'write', ate: 'eat', swam: 'swim', took: 'take', got: 'get', sent: 'send', met: 'meet', drew: 'draw', sang: 'sing', drove: 'drive', rode: 'ride', built: 'build', paid: 'pay', spoke: 'speak', saw: 'see', slept: 'sleep', spent: 'spend', taught: 'teach', won: 'win', gave: 'give', read: 'read', held: 'hold', had: 'have', hung: 'hang', threw: 'throw', brought: 'bring', found: 'find', cut: 'cut', put: 'put', swept: 'sweep', fed: 'feed', sold: 'sell', learnt: 'learn', left: 'leave', beat: 'beat', caught: 'catch', told: 'tell' };
  const present = w => { w = w.toLowerCase(); if (PAST[w]) return PAST[w]; if (!/ed$/.test(w) || /^(need|feed|bed|speed|red|weed|bleed|breed|seed|hundred|embed|succeed)$/.test(w)) return null; const a = w.slice(0, -2), b = w.slice(0, -1); if (/ied$/.test(w)) return w.slice(0, -3) + 'y'; if (verbs.has(b)) return b; if (verbs.has(a)) return a; if (/(.)\1$/.test(a) && !/(ss|ll|zz|ff)$/.test(a)) return a.slice(0, -1); return /(?:[cgsvz]|at|ut|ur|ir|in|iz|as|os)$/.test(a) && !/(ss|sh|ch|rk|lk)$/.test(a) ? b : a; };
  const ing = w => /ing$/.test(w) ? w : /ie$/.test(w) ? w.slice(0, -2) + 'ying' : /[^aeiou]e$/.test(w) ? w.slice(0, -1) + 'ing' : /^(run|swim|knit|plan|get|sit|win|program|sew)$/.test(w) && w !== 'sew' ? w + w.slice(-1) + 'ing' : w + 'ing';
  const near1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2); };
  const spell = s => { const m = s.match(/^([a-z]+)(\s.+)?$/i); if (!m) return s; let w = m[1].toLowerCase(), t = m[2] || ''; if (/ing$/.test(w) && /^\s(?:for|to|the|an?|my|some|with|on|in|at|\d+)\b/i.test(t)) { const a = w.slice(0, -3), b = [a, a + 'e', a.slice(0, -1)].find(x => verbs.has(x)); if (b) w = b; } else if (w.length > 5 && !verbs.has(w)) w = [...verbs].find(v => v.length > 4 && near1(w, v)) || w; return w === m[1].toLowerCase() ? s : w + t; };
  const STOP = new Set('a an the my your our his her their to of for in on at and or with some one do go get make have be is it this that i me from by up out about all more first new next pass finish read write quest exam test course chapter summarize summarise summary study practice practise run part good participate half full time day week'.split(' '));


  const STEPS = [
    ['Plan my study days for {x}', 'Summarize the first chapter of {x}', 'Do one past exam paper for {x}'],
    ['Do one driving theory test', 'Book a driving lesson', 'Practise parking for an hour'],
    ['Write an outline for {x}', 'Write one page for {x}', 'Ask my supervisor for feedback'],
    ['Practise vocabulary for 15 minutes', 'Listen to a podcast in the language', 'Have a short talk with a native speaker'],
    ['Go for an easy run', 'Do one long slow run', 'Make a training plan for {x}'],
    ['Go for a bike ride', 'Go for a swim', 'Make a training plan for {x}'],
    ['Go to the gym', 'Do a 20 minute home workout', 'Make a weekly training plan'],
    ['Go to training', 'Practise my weakest point for 30 minutes', 'Watch one match and take notes'],
    ['Go for a 30 minute walk', 'Cook a healthy dinner', 'Book a checkup with my doctor'],
    ['Write down why I want to stop', 'Ask my doctor or pharmacist about help to quit', 'Go one day without it'],
    ['Go to bed before eleven', 'Leave my phone out of the bedroom tonight', 'Go for a walk without my phone'],
    ['Update my CV', 'Apply for one job', 'Prepare answers for an interview'],
    ['Write the idea on one page', 'Talk to one possible customer', 'Set up a simple web page'],
    ['Make a monthly budget', 'Cancel one subscription I do not use', 'Set up an automatic transfer to savings'],
    ['Make a list of everything to arrange', 'Declutter one room', 'Compare three offers'],
    ['Write an outline', 'Write one page', 'Ask a friend to read a chapter'],
    ['Practise for 30 minutes', 'Record one take', 'Pick the set list'],
    ['Write down the smallest first version', 'Work on it for an hour', 'Show it to one person'],
    ['Compare travel dates and prices', 'Make a list of places to see', 'Check my passport'],
    ['Make the guest list', 'Compare two venues', 'Set a budget'],
    ['Text one old friend', 'Sign up for a club or class', 'Invite someone for coffee'],
    ['Pick my next book', 'Read for half an hour', 'Read one chapter before bed']];
  const SKILLS = [
    ['Solve one coding exercise', 'Program for an hour', 'Build one small feature'],
    ['Practise {x} for 20 minutes', 'Learn one new song', 'Record myself and listen back'],
    ['Make one quick sketch', 'Copy a study from a reference', 'Finish one small piece'],
    ['Write for 20 minutes', 'Rewrite one old paragraph', 'Ask someone for feedback'],
    ['Cook one new recipe', 'Practise knife skills while making dinner', 'Bake bread'],
    ['Practise {x} vocabulary for 15 minutes', 'Listen to a {x} podcast', 'Write five sentences in {x}'],
    ['Go for an easy session of {x}', 'Do an interval session', 'Stretch for 10 minutes'],
    ['Go to {x} practice', 'Drill one technique for 30 minutes', 'Watch one match and take notes'],
    ['Record a two minute talk', 'Speak up once in a meeting', 'Practise a presentation out loud'],
    ['Solve three practice problems', 'Watch one lesson on {x}', 'Explain one idea in my own words'],
    ['Go out and take ten photos', 'Edit one shot start to finish', 'Study one photo I like'],
    ['Play one game', 'Review a game I lost', 'Solve ten puzzles']];
  const IDEAS = { education: ['Review my notes for 20 minutes', 'Read one article about something new', 'Watch one lecture'], health: ['Go for a 20 minute walk', 'Go to bed before eleven', 'Cook a healthy meal'], sports: ['Go for a run', 'Do a 15 minute home workout', 'Go to the gym'], friends: ['Call a friend', 'Text someone I have not seen in a while', 'Invite someone for coffee'], creative: ['Draw for 15 minutes', 'Take ten photos', 'Write one paragraph'], home: ['Tidy one room', 'Clear the laundry', 'Sort one drawer'], work: ['Clear my inbox', 'Plan tomorrow', 'Finish the task I keep putting off'], leisure: ['Read for half an hour', 'Watch a film', 'Go to a cafe'] };

  const NOSKILL = /^(?:my )?(?:grades?|scores?|marks?|cv|resume|health|sleep|sleeping|relationship|life|situation|mood|condition|website|results?|time|posture|diet)\b/i;
  function skillIn(s) {
    let m = s.match(/\b(?:get|become|be|getting|becoming)\s+(?:(?:much|a lot|a bit|way|even|really)\s+)?(?:better|good|great|skilled|fluent|excellent|pro)\s+(?:at|in|with)\s+(.+)$/i) || s.match(/^(?:improve|level up|develop|sharpen|train|work on)\s+(?:my\s+|on\s+(?:my\s+)?|in\s+)?(.+?)\s+skills?$/i) || s.match(/^(?:improve|level up)\s+(?:my\s+|on\s+(?:my\s+)?|in\s+|at\s+)(.+)$/i) || s.match(/^master\s+(.+)$/i) || s.match(/^(?:start\s+)?learn(?:ing)?\s+(?:how\s+)?(to\s+.+)$/i) || s.match(/^(?:start\s+)?learn(?:ing)?\s+((?!the\b|an?\b|my\b|about\b|for\b|chapter|new\b|some\b|this\b|that\b|all\b|lines\b)[a-z+#]+(?:\s+(?!for\b|by\b)[a-z+#]+){0,2})$/i);
    if (!m) return null; let n = m[1].trim(); if (NOSKILL.test(n)) return null;
    if (/^to\s/i.test(n)) { const w = n.slice(3).split(' '); w[0] = ing(w[0].toLowerCase()); n = w.join(' '); }
    n = n.replace(/^(?:my|the|a|an)\s+/i, '').replace(/^playing (?:the )/i, 'playing ').replace(/\s+skills?$/i, '').replace(/[.!?,]+$/, '');
    return n.split(' ').length <= 5 ? n.replace(/\b(?:spanish|french|dutch|german|english|italian|portuguese|japanese|korean|chinese|arabic|russian|turkish|polish)\b/g, w => w[0].toUpperCase() + w.slice(1)) : null;
  }


  const lowFirst = s => /^(?:I\b|[A-Z]{2})/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
  const topicOf = t => { const t0 = lowFirst(t); let x = t0.replace(/^(?:pass|ace|finish|complete|get|run|do|win|write|publish|participate in|take part in|compete in|reach|make|train for|study for|learn)\s+/i, '').replace(/^(?:all )?(?:my|the|an?|our)\s+/i, ''); if (x === t0 && verbs.has(x.split(' ')[0].toLowerCase())) return ''; x = x.replace(/\s*\b(?:exam|exams|test|final|finals|midterm|course)\b\s*/ig, ' ').trim(); return x.length > 32 || /^(?:for|in|on|of|this|at)?$/i.test(x) ? '' : /marathon|race|triathlon|thesis|paper|degree/i.test(x) ? 'the ' + x : x; };



  const label = (k, t) => { const n = Math.round((D(k) - D(t)) / 864e5); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 1 && n < 7 ? D(k).toLocaleDateString('en-GB', { weekday: 'long' }) : D(k).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }); };
  const cap = s => s[0].toUpperCase() + s.slice(1), month = m => cap(MON[m]), go = /^(?:i\s+)?(?:just\s+)?(?:go|going|went|drive|drove|walk|walked|cycle|cycled|head|headed|stop|stopped)\s+(?:by|to|into)\b/i;
  const isVerb = s => { const w = strip(s).replace(/^(?:i|we)\s+(?:(?:just|also|already)\s+)*/i, '').split(/\s+/)[0]?.toLowerCase() || ''; return verbs.has(w) || verbs.has(present(w)); };
  const GONE = { done: 'do', gone: 'go', eaten: 'eat', written: 'write', taken: 'take', been: 'be', run: 'run', swum: 'swim', drawn: 'draw', seen: 'see', spoken: 'speak' };
  (g.Lang ||= {}).en = {
    name: 'English', locale: 'en-GB', model: 'base', when, strip, skill: skillIn, label, month,
    learn(ex) {
      verbs = new Set([...ex.map(e => e[3].split(' ')[0].toLowerCase()), ...'practice take bring pick drop email message phone meet train study code program learn book order find look check try start stop finish complete ask tell talk speak listen eat drink sleep rest wake hang throw catch run jog swim lift climb ski skate dance sing act film shoot print scan sign renew replace install update upgrade research compare choose decide list sort sweep dust wipe scrub polish sew fix test submit post publish share'.split(' ')]);
      for (const w of ['yoga', 'football', 'interval', 'climbing', 'no', 'one', 'date', 'volleyball']) verbs.delete(w);
    },
    begin: t => t.replace(/\bcomp\.\s*sci\b\.?/gi, 'comp sci').replace(/\bto to (the|an?|my)\b/gi, 'to go to $1'),
    task: rest => strip(rest.replace(/^(?:i|we)\s+(?:(?:really|also|just)\s+)?(?:want|need)\s+(?!to\b)/i, 'get ')),
    raw: rest => rest.replace(/^(?:(?:ok|okay|so|hey|and|also|then|oh|yes|today|well),?\s+)+/i, ''),
    title: s => tidy(spell(s)), startsWithVerb: t => verbs.has(t.split(' ')[0].toLowerCase()), practise: n => 'practise ' + n,
    split: /\n+|;\s*|(?<=[a-z\d)])[.!]+\s+(?=[A-Z]|i\b)|,?\s+(?:and\s+)?(?:then|also|after that)\s+(?=i\b|[a-z]+\s)|,?\s+and\s+(?=i\s+(?:also\s+)?(?:want|need|have|should|must|'?ll|will))/i,
    comma: /,\s*(?:and\s+)?/, and: /\s+and\s+/, pair: /^(.+?)\s+and\s+(.+)$/i, isVerb, one: s => strip(s).split(' ').length > 1, purpose: (a, b) => go.test(strip(a)) || /\b(?:it|them|there)\b/i.test(b),
    bareDay: t => t.match(/^(?:on |it'?s |the )*(\d{1,2})(?:st|nd|rd|th)?[.!]?$/i)?.[1],
    onlyDate: r => /^(?:(?:it|that|this|the|my|exam|race|test|event|deadline|is|its|it's|will be|be|on|i think|probably|around|at)\s*)*$/.test(r), noDate: t => /^(?:no|none|not sure|i don'?t know|dunno|idk|no idea|no date|not yet|later)\b.{0,25}$/i.test(t),
    thanks: /^(?:thanks?|thank you|thx|ty|cheers)\b.{0,20}$/i, hi: /^(?:hi|hey|hello|yo|hiya|good (?:morning|evening|afternoon))[\s!.,]*$/i, ok: /^(?:ok|okay|cool|nice|great|perfect|good|yes|no|yeah|nope)[\s!.]*$/i,
    ideasQ: /\b(?:what (?:should|can|could|shall) i (?:do|work on)|(?:give me|any|some|need) (?:some |an? )?(?:ideas?|suggestions?|quests?)\b|suggest (?:me )?(?:something|a|some)|i'?m bored|im bored|what now|what'?s next|don'?t know what to do)/i,
    listQ: /^(?:what(?:'s| is| are| do i)|show|list|which)\b.*\b(?:today|quests?|to ?do|left|open|planned|goals?|have to do)\b/i, listLong: /goal|long/, listToday: /today/, howQ: /^(?:how am i doing|how(?:'s| is) (?:it|my life|my path) going)/i,
    failed: raw => { const m = raw.match(/^(?:i\s+|we\s+)?(?:(?:just|sadly|unfortunately)\s+)?(?:failed|flunked|did(?:n'?t| not) (?:pass|make|succeed|get|finish|win)|missed|lost)\b\s*(.*)$/i); return m && { obj: m[1], it: /^(?:it|that)?[.!]?$/i.test(m[1]), itStart: /^(?:it|that)\b/i.test(m[1]) }; },
    pass: 'pass',
    didnt: raw => /^(?:i|we)\s+(?:did(?:n'?t| not)|could(?:n'?t| not)|have(?:n'?t| not)|can(?:'?t|not)|won'?t)\b/i.test(raw) ? tidy(raw.replace(/^\S+\s+\S+\s+/, '')) : null,
    done(raw, rawBack) {
      const first = raw.match(/^(?:i|we)\s+(?:(?:just|already|finally|also|actually)\s+)*([a-z]+)\b\s*(.*)$/i) || raw.match(/^(?:i|we)(?:'ve| have|ve)\s+(?:(?:just|already|finally|also|now)\s+)*([a-z]+)\b\s*(.*)$/i) || raw.match(/^(?:just|already|finally)\s+([a-z]+)\b\s*(.*)$/i) || raw.match(/^([a-z]+)\b\s*(.*)$/i), I = /^(?:i|we|just|already|finally)\b/i.test(raw), verb = first && first[1].toLowerCase(); let was = verb && present(verb);
      if (!was && /^(?:i|we)(?:'ve| have|ve)\b/i.test(raw) && GONE[verb]) was = GONE[verb]; if (!was && verb === 'done') was = 'do';
      if (was && !I && /^(?:read|cut|put|beat|left|got|had|found|need)$/.test(verb)) was = null; if (/^i(?:'?m| am)\b/i.test(raw)) was = null;
      if (!was) return null;
      const obj = (rawBack.match(new RegExp('\\b' + verb + "\\b\\s*(.*)$", 'i'))?.[1] || '').replace(/^(?:with|doing)\s+/i, '').replace(/\s+(?:already|now)$/i, '').replace(/[.!]+$/, '').trim();
      return { obj, noun: /^(?:it|that|this|them|all of (?:it|them))?$/i.test(obj), phrase: /^(?:do|finish|complete)$/.test(was) ? obj : was + ' ' + obj, passed: verb === 'passed', res: /^(?:passed|won|succeeded)$/.test(verb), end: /^(?:finished|completed|done|did|passed|succeeded|won|made|got)$/.test(verb),
        title: tidy(spell(/^(?:be)$/.test(was) ? obj : (was === 'complete' ? 'finish' : was) + ' ' + obj).replace(/\band ([a-z]+)\b/gi, (a, x) => { const y = present(x); return y && verbs.has(y) ? 'and ' + y : a; })) };
    },
    remove: s => { const m = s.match(/^(?:remove|delete|cancel|scrap|drop(?! off)|forget(?: about)?|never ?mind)\b\s*(.*)$/i); return m && { obj: m[1], it: /^(?:it|that|this|the last one|that one)?[.!]?$/i.test(m[1]), sure: /^(?:remove|delete|never)/i.test(s) }; },
    move: s => { const m = s.match(/^(?:move|postpone|reschedule|push(?: back)?|shift|delay)\b\s*(.*?)(?:\s+(?:to|until|till|back))?$/i); return m && { obj: m[1], it: /^(?:it|that|this|that one)?$/i.test(m[1]), soft: /^(?:postpone|reschedule|delay)/i.test(s) }; },
    isOn: s => s.match(/^(?:the|my)\s+(.+?)\s+(?:is|will be|takes place|starts)$/i)?.[1],
    feels: /^(?:i(?:'m| am|m)|i feel|feeling|im)\s+(?!going|planning)(?:so |very |really |a bit |kinda |pretty )?(?:tired|sad|stressed|exhausted|down|lonely|anxious|overwhelmed|burnt? out|sick|ill|depressed|angry|not (?:feeling )?well|not ok(?:ay)?)\b/i,
    question: (part, rest) => /\?\s*$/.test(part) && /^(?:what|who|why|how|when|where|which|is|are|do|does|did|can|could|will|would|should)\b/i.test(rest),
    topic: topicOf, bare: / (?:for|of|on|in) \{x\}/g, it: 'it', event: /exam|race|marathon|test|concert|tournament|competition|triathlon|perform|wedding|pass\b|interview/i,
    steps: STEPS, skills: SKILLS, ideas: IDEAS,
    moreGoal(t) { const L = lowFirst(t), to = verbs.has(L.split(' ')[0].toLowerCase()) ? 'to ' + L : 'for ' + L; return ['Write down the first three steps ' + to, 'Plan one free hour ' + to]; }, moreSkill: ['Practise {x} for 30 minutes', 'Watch one lesson on {x}', 'Do one small {x} project'],
    areas: Object.fromEntries('education health sports friends creative home work leisure'.split(' ').map(a => [a, a])),
    say: {
      started: 'The timer is running.', runs: 'That timer is already running.', paused: 'Paused. Your progress is kept.', idle: 'No timer is running right now.', whole: 'This one has to be done in one go, so stopping sets it back to zero. Use the button if you want that.', noTimer: 'There is no quest with a timer yet. Try “study for 30 minutes”.',
      timer: k => k === 'fast' ? 'It has a timer. If you stop feeling well, just stop and eat something.' : k ? 'It has a timer that you can pause.' : 'It has a timer that runs in one go.', timers: 'Some have a timer.',
      crisis: "That sounds really heavy, and I haven't made it a quest. I'm only a small app, so please reach out to a person now: someone you trust, your local emergency number if you're in danger, or a crisis line. findahelpline.com lists one for every country.",
      harm: "I won't make a quest out of hurting someone. If things have got this tense, it can help to step away and talk to someone you trust first.",
      unsafe: "I won't make that a quest, because it could really hurt your body. If your weight or eating is on your mind, a doctor or dietitian can help you with it safely.",
      thanks: "You're welcome.", hi: 'Hi. What do you want to do?', ok: 'Good. Tell me when there is something else you want to do.', quiet: (a, b) => `You've done little for ${a} and ${b} lately. One of these could fit.`, fresh: 'Here are a few small ones to start with.',
      open1: 'This one is open.', open: 'These are open.', open0: 'Nothing is open right now.', how: (a, x) => `In the last two weeks you did most for ${a}, with ${x} XP. The Lifepath tab shows the rest.`, how0: 'Nothing is finished yet in the last two weeks. One small quest gets the path started.',
      set: d => `Set for ${d}.`, day: m => `Which day in ${m}?`, noDate: 'Fine, it can stay open. Tap the quest to add a date later.', failed: t => `Marked ${t} as failed. The XP you earned preparing stays yours.`, which: 'Which one do you mean?', noGoal: "That's all right. There's no long-term quest open for it.",
      stays: 'No problem. It stays on your list, and you can move it by telling me a day.', later: 'No problem. Tell me if you want to plan it for another day.', logged: 'Logged as done.', marked: 'Marked as done.', logWhat: 'Good. Tell me what you did and I will log it.', removed: 'Removed.', noFind: "I couldn't find that quest. You can delete one by tapping it.",
      moved: d => `Moved to ${d}.`, setQ: (t, d) => `${t} is set for ${d}.`, feels: "Sorry it's a hard moment. Nothing has to be done right now. If you want something gentle, one of these could help, and so can telling someone how you feel.", gentle: ['Go for a short walk', 'Call a friend', 'Go to bed early'],
      skill: k => `${k} is now a skill. Quests that practise it will raise its level.`, skillOld: k => `${k} is already one of your skills. Here is something to practise.`, question: "I can't answer general questions. I can set up quests, mark them done, move them to another day, or suggest something if you ask for ideas.",
      tell: 'Tell me what you want to do, like “go for a run tomorrow”.', dupMoved: d => `That was already on your list, so I moved it to ${d}.`, dup: 'That one is already on your list.', long: 'Set up as a long-term quest.', when: 'When is it?', reach: 'Is there a date you want to reach it by?',
      unsure: "Added, but I'm not sure how big this one is. Tap it to change the effort.", added: 'Added.', addedFor: d => `Added for ${d}.`, helps: t => `It helps with ${t}.`, addedN: n => `Added ${n} quests.`, helpsSome: t => `Some of them help with ${t}.`, whenIs: t => `When is “${t}”?`, linked: n => n === 1 ? 'One quest you already had now counts towards it.' : `${n} quests you already had now count towards it.`
    }
  };
})(window);
