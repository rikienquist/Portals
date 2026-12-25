(function () {
  'use strict';
  var G = Golf, $ = function (id) { return document.getElementById(id); }, TEES = 1;
  var S = { view: 'home', tab: 'score', code: null, hole: null, draft: {}, team: null, msg: '', lr: [], seq: 0, admin: false };
  var home = load('home') || { rounds: [], players: [] }, queue = load('q') || [], sending = false, down = false, F = null;

  function load(k) { try { return JSON.parse(localStorage.getItem('golf.' + k)); } catch (e) { return null; } }
  function store(k, v) { try { localStorage.setItem('golf.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function four(f) { return f === G.WOLF || f === G.LR; }
  function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { $('toast').classList.remove('on'); }, 2600); }

  /* ---- talking to the sheet ---- */
  function call(q) {
    var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 30000);
    return fetch(API, { method: 'POST', body: JSON.stringify(q), signal: ac.signal }).then(function (r) { return r.json(); }).then(function (x) {
      clearTimeout(t); if (down) { down = false; net(); }
      if (!x.ok) { var e = new Error(x.error); e.server = !x.retry; throw e; }
      return x;
    }, function (e) { clearTimeout(t); down = true; net(); throw e; });
  }
  function net() {
    var n = queue.length, el = $('net');
    el.hidden = !(n && down) && !(down && S.view === 'round');
    el.textContent = n ? 'No signal. ' + n + (n === 1 ? ' save is' : ' saves are') + ' kept on this phone and will send when you\'re back.' : 'No signal. Showing the last scores this phone got.';
  }
  function keep(r) { store('r.' + r.code, r); }
  function push(op) { queue.push(op); if (!store('q', queue)) toast('This phone could not keep a backup of that score.'); flush(); }
  function flush() {
    if (sending || !queue.length) { net(); return; }
    sending = true;
    var op = queue[0];
    function done(x) { S.seq++; queue.shift(); store('q', queue); if (x) keep(x.round); sending = false; net(); if (x && x.round.code === S.code) soft(); flush(); }
    call(op).then(done, function (e) {
      if (e.server) { S.msg = 'Hole ' + op.hole + ' was not saved: ' + e.message; done(null); render(); return; }
      sending = false; net();
    });
  }
  // the last copy from the sheet, plus anything this phone has not sent yet
  function round() {
    var r = S.code && load('r.' + S.code); if (!r) return null;
    queue.forEach(function (q) {
      if (q.code !== r.code) return;
      r.players.forEach(function (p) { if (q.scores && p.slot in q.scores) p.holes[q.hole - 1] = q.scores[p.slot]; });
      if (typeof q.pick === 'string') r.picks[q.hole - 1] = q.pick;
    });
    return r;
  }
  function poll() {
    if (document.hidden) return;
    flush();
    if (S.view === 'round' && !sending) {
      var s = S.seq, c = S.code;
      call({ a: 'get', code: c }).then(function (x) {
        if (s !== S.seq || c !== S.code || sending) return;
        var was = localStorage.getItem('golf.r.' + c); keep(x.round);
        if (was !== localStorage.getItem('golf.r.' + c)) soft();
      }, function (e) { if (e.server && c === S.code) { S.msg = e.message; render(); } });
    }
  }
  function refreshHome() { call({ a: 'home' }).then(function (x) { home = { rounds: x.rounds, players: x.players }; store('home', home); if (S.view === 'home') render(); else if (S.view === 'new' && F && !F.ready) newForm(); }, function () { if (S.view === 'home') render(); }); }
  // redraw for new scores, but never under someone's finger
  function soft() { var a = document.activeElement; if (a && /^(INPUT|SELECT)$/.test(a.tagName)) return; render(); }

  /* ---- screens ---- */
  function go(view, code) {
    S.view = view; S.msg = ''; S.draft = {}; S.lr = []; S.admin = false; F = null;
    if (view === 'round') { S.code = code; S.tab = 'score'; S.hole = null; S.team = load('team.' + code); history.replaceState(null, '', '#' + code); }
    else { S.code = null; history.replaceState(null, '', location.pathname + location.search); }
    if (view === 'new') { newForm(); } else render();
    window.scrollTo(0, 0);
    if (view === 'home') refreshHome(); if (view === 'round') poll();
  }
  function render() {
    net();
    $('back').hidden = S.view === 'home'; $('tabs').hidden = S.view !== 'round';
    if (S.view === 'home') { $('title').textContent = 'Golf Scorer'; $('main').innerHTML = homeHtml(); }
    if (S.view === 'round') {
      var r = round();
      $('title').textContent = r ? r.course : 'Round ' + S.code;
      if (!r) { $('tabs').hidden = true; $('main').innerHTML = S.msg ? '<div class="say bad">' + esc(S.msg) + '</div>' : '<p class="mute">Loading the round…</p>'; return; }
      if (!COURSES[r.course]) { $('main').innerHTML = '<div class="say bad">This app doesn\'t have the course "' + esc(r.course) + '". Check its name in the Rounds tab.</div>'; return; }
      var tabs = [['score', 'Scores'], ['board', 'Leaderboard'], ['card', 'Scorecard'], ['info', 'Round']];
      if (r.status !== 'Active') { tabs.shift(); if (S.tab === 'score') S.tab = 'board'; }
      $('tabs').innerHTML = tabs.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('');
      $('main').innerHTML = (S.msg ? '<div class="say bad">' + esc(S.msg) + '</div>' : '') + { score: scoreHtml, board: boardHtml, card: cardHtml, info: infoHtml }[S.tab](r, COURSES[r.course]);
    }
  }
  function day(d) { var p = String(d).split('-'); return p.length === 3 ? new Date(+p[0], p[1] - 1, +p[2]).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' }) : d; }
  function homeHtml() {
    function list(a) { return a.map(function (r) { return '<button class="item" data-open="' + esc(r.code) + '"><b>' + esc(r.course) + '</b><span class="mute">' + esc(r.format) + ' · ' + esc(day(r.date)) + ' · ' + esc(r.code) + '<br>' + esc(r.names.join(', ')) + '</span></button>'; }).join(''); }
    var on = home.rounds.filter(function (r) { return r.status === 'Active'; }), old = home.rounds.filter(function (r) { return r.status !== 'Active'; });
    return '<button class="b main" data-go="new">New round</button><div class="card" style="margin-top:12px"><h2>Join a round</h2><div class="row"><input id="code" maxlength="5" autocapitalize="characters" autocomplete="off" autocorrect="off" placeholder="5-letter code" aria-label="Round code"><button class="b" data-do="join" style="flex:0 0 90px">Join</button></div></div>' +
      '<h2>Rounds being played</h2>' + (list(on) || '<p class="mute">None right now.</p>') + '<h2 style="margin-top:18px">Past rounds</h2>' + (list(old) || '<p class="mute">Finished rounds show up here.</p>');
  }

  function opts(a, sel) { return a.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === sel ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
  function teesOf(course) { return Object.keys(COURSES[course].tees); }
  function newForm(r) { // new round, another team (r), or different players (r)
    var course = r ? r.course : Object.keys(COURSES)[0];
    F = { r: r || null, course: course, format: r ? r.format : G.BB, team: '', sel: [], id: Date.now().toString(36) + Math.random().toString(36).slice(2), ready: home.players.length > 0 };
    S.view = 'new'; $('back').hidden = false; $('tabs').hidden = true; $('title').textContent = r ? (four(r.format) ? 'Change players' : 'Add a team') : 'New round';
    $('main').innerHTML = !F.ready ? '<p class="mute">Loading players… A new round needs signal.</p>' :
      (r ? '' : '<div class="card"><label for="fc">Course</label><select id="fc">' + opts(Object.keys(COURSES).map(function (c) { return [c, c]; }), course) + '</select><label for="ff">Game</label><select id="ff">' + opts([[G.BB, '2-Person Net Best Ball'], [G.WOLF, 'Wolf'], [G.SCR, '2-Man Scramble'], [G.LR, 'Left-Right']], F.format) + '</select></div>') +
      '<div id="fp"></div><div id="fe"></div><button class="b main" data-do="make">' + (r ? 'Save' : 'Start round') + '</button>' + (r ? '<p><button class="b" data-open="' + esc(r.code) + '">Cancel</button></p>' : '');
    if (F.ready) formPlayers();
  }
  function formPlayers() {
    var n = four(F.format) ? 4 : 2, tees = teesOf(F.course);
    for (var i = 0; i < n; i++) { F.sel[i] = F.sel[i] || { name: '', tee: '' }; if (tees.indexOf(F.sel[i].tee) < 0) F.sel[i].tee = tees[Math.min(TEES, tees.length - 1)]; }
    F.sel.length = n;
    $('fp').innerHTML = '<div class="card"><h2>' + (n === 4 ? 'Players' : F.r ? 'New team' : 'Your team') + '</h2>' + (n === 2 ? '<label for="ft">Team name</label><input id="ft" maxlength="24" autocomplete="off" value="' + esc(F.team) + '">' : '') +
      F.sel.map(function (p, i) {
        var lab = F.format === G.WOLF ? 'Wolf on holes ' + [1, 5, 9, 13].map(function (h) { return h + i; }).join(', ') : 'Player ' + (i + 1);
        return '<label for="fn' + i + '">' + lab + '</label><div class="row"><select id="fn' + i + '" data-n="' + i + '">' + opts([['', 'Pick a player']].concat(home.players.map(function (q) { return [q[0], q[0] + ' (' + q[1] + ')']; })), p.name) + '</select><select data-t="' + i + '" aria-label="Tee for ' + lab + '">' + opts(tees.map(function (t) { return [t, t]; }), p.tee) + '</select></div>';
      }).join('') + '<p class="mute" id="fh"></p>' + (n === 2 && !F.r ? '<p class="mute">Other teams can add themselves with the round code.</p>' : '') + '</div>';
    hint();
  }
  function hint() {
    var c = COURSES[F.course], ps = F.sel.filter(function (p) { return p.name; }).map(function (p) { return { name: p.name, tee: p.tee, hcp: (home.players.filter(function (q) { return q[0] === p.name; })[0] || [0, 0])[1] }; });
    $('fh').textContent = !ps.length ? '' : 'Course handicaps: ' + ps.map(function (p) { return p.name + ' ' + G.courseHcp(c, p); }).join(', ') + (F.format === G.SCR && ps.length === 2 ? '. Team: ' + G.scrambleHcp(c, ps[0], ps[1]) : '');
  }
  function make(btn) {
    var n = F.sel.map(function (p) { return p.name; }), err = '';
    if (n.indexOf('') >= 0) err = 'Pick every player.';
    else if (n.some(function (x, i) { return n.indexOf(x) !== i; })) err = 'Each player can only be picked once.';
    else if (!four(F.format) && !F.team.trim()) err = 'Enter a team name.';
    if (err) { $('fe').innerHTML = '<div class="say bad">' + err + '</div>'; return; }
    var f = F, ps = F.sel.map(function (p) { return { name: p.name, tee: p.tee, team: f.team.trim() }; });
    btn.disabled = true; $('fe').innerHTML = '<p class="mute">Saving…</p>';
    call(f.r ? { a: four(f.format) ? 'setPlayers' : 'addTeam', code: f.r.code, players: ps } : { a: 'create', id: f.id, course: f.course, format: f.format, players: ps }).then(function (x) {
      S.seq++; keep(x.round);
      var mine = x.round.players.filter(function (p) { return p.name === ps[0].name; })[0]; if (mine && mine.team) store('team.' + x.round.code, mine.team);
      if (F !== f) return;
      go('round', x.round.code); if (!f.r) { S.tab = 'info'; render(); }
    }, function (e) { if (F !== f) return; btn.disabled = false; $('fe').innerHTML = '<div class="say bad">' + esc(e.server ? e.message : 'No signal, so that didn\'t save. Try again.') + '</div>'; });
  }

  function mine(r) { // players this phone is scoring
    if (four(r.format)) return r.players;
    var ts = G.teams(r), t = ts.filter(function (x) { return x.name === S.team; })[0] || ts[0];
    if (!t) return []; S.team = t.name; return r.format === G.SCR ? [t.players[0]] : t.players;
  }
  function status(r, ps, h) {
    var n = ps.filter(function (p) { return p.holes[h] !== null; }).length, pick = !four(r.format) || !!r.picks[h];
    return n === ps.length && pick ? 'done' : n || (four(r.format) && pick) ? 'part' : '';
  }
  function shown(c, p, h) { return p.slot in S.draft ? S.draft[p.slot] : p.holes[h] !== null ? p.holes[h] : G.parsFor(c, p.tee)[h]; }
  function teeTag(c, tee) { var t = G.teeOf(c, tee); return '<span class="tee" style="background:' + t.color + ';color:' + t.text + '">' + esc(tee) + '</span>'; }
  function nextOpen(r, ps, from) { for (var i = 0; i < 18; i++) { var h = (from + i) % 18; if (status(r, ps, h) !== 'done') return h; } return null; }

  function scoreHtml(r, c) {
    var ps = mine(r); if (!ps.length) return '<div class="say warn">There are no players in this round.</div>';
    if (S.hole === null) { S.hole = nextOpen(r, ps, 0); if (S.hole === null) S.hole = 17; }
    var h = S.hole, ts = G.teams(r), out = '', pg = four(r.format) ? G.pointsGame(c, r) : null, scr = r.format === G.SCR;
    if (!pg && ts.length > 1) out += '<div class="card"><h2>Your team</h2><div class="chips">' + ts.map(function (t) { return '<button class="b' + (t.name === S.team ? ' sel' : '') + '" data-team="' + esc(t.name) + '">' + esc(t.name) + '</button>'; }).join('') + '</div></div>';
    out += '<div class="holes">' + Array.from({ length: 18 }, function (_, i) { return '<button data-hole="' + i + '" class="' + status(r, ps, i) + (i === h ? ' on' : '') + '" aria-label="Hole ' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '</div>';
    out += '<div class="card"><div class="hh"><strong>Hole ' + (h + 1) + '</strong><span>Par ' + G.parsFor(c, ps[0].tee)[h] + '</span>' + (scr ? '<span class="mute">Stroke index ' + G.siFor(c, ps[0].tee)[h] + '</span>' : '') + '</div>';
    if (r.format === G.WOLF) out += wolfPick(r, pg, h);
    if (r.format === G.LR) out += lrPick(r, pg, h);
    var team = ts.filter(function (t) { return t.name === S.team; })[0];
    out += ps.map(function (p) {
      var i = r.players.indexOf(p), hc = pg ? pg.adj[i] : scr ? G.scrambleHcp(c, team.players[0], team.players[1]) : G.courseHcp(c, p);
      var st = G.strokes(hc, G.siFor(c, p.tee)[h]), v = shown(c, p, h), side = pg && r.format === G.LR && pg.holes[h].pick ? (pg.holes[h].pick.left.indexOf(i) >= 0 ? '⬅️ ' : '➡️ ') : pg && pg.holes[h].wolf === i ? '🐺 ' : '';
      return '<div class="p"><div class="who"><b>' + side + esc(scr ? team.players.map(function (q) { return q.name; }).join(' & ') : p.name) + '</b>' + teeTag(c, p.tee) + '<span class="mute">hcp ' + hc + '</span>' + (st > 0 ? '<span class="stk">' + st + (st === 1 ? ' stroke' : ' strokes') + '</span>' : st < 0 ? '<span class="stk">gives ' + -st + '</span>' : '') + '</div>' +
        '<div class="step"><button class="b" data-step="-1" data-slot="' + p.slot + '" aria-label="One less for ' + esc(p.name) + '"' + (v === 'X' || v <= 1 ? ' disabled' : '') + '>−</button><output>' + (v === 'X' ? '–' : v) + '</output><button class="b" data-step="1" data-slot="' + p.slot + '" aria-label="One more for ' + esc(p.name) + '"' + (v === 'X' || v >= 20 ? ' disabled' : '') + '>+</button><span class="net">' + (v === 'X' ? 'No score' : 'Net ' + (v - st)) + '</span>' +
        (scr ? '' : '<button class="b pu' + (v === 'X' ? ' sel' : '') + '" data-pu="' + p.slot + '" aria-pressed="' + (v === 'X') + '">Picked up</button>') + '</div></div>';
    }).join('');
    out += preview(r, c, ps, h, pg);
    return out + '<button class="b main" data-do="save">Save hole ' + (h + 1) + '</button></div>';
  }
  function withDraft(r, c, ps, h) { ps.forEach(function (p) { p.holes[h] = shown(c, p, h); }); return r; }
  function names(r, ids) { return ids.map(function (i) { return esc(r.players[i].name); }).join(' & '); }
  function preview(r, c, ps, h) {
    withDraft(r, c, ps, h);
    if (r.format === G.SCR || r.format === G.BB) {
      var t = G.teams(r).filter(function (x) { return x.name === S.team; })[0], b = r.format === G.SCR ? G.scrambleHole(c, t, h) : G.bestBall(c, t, h);
      return b ? '<div class="say">' + (r.format === G.SCR ? 'Net ' : 'Best net ball: ') + '<b>' + b.net + '</b> (' + G.vs(b.net - b.par) + ')</div>' : '<div class="say">No score for the team on this hole.</div>';
    }
    var x = G.pointsGame(c, r).holes[h], pts = x.pts.map(function (v, i) { return v ? esc(r.players[i].name) + ' +' + v : ''; }).filter(Boolean).join(', '), carry = x.mult > 1 ? '<div class="say warn">Carried over: this hole is worth ×' + x.mult + '.</div>' : '';
    if (!x.pick || (x.pick.type === 'partner' && x.pick.partner === x.wolf)) return carry + '<div class="say warn">' + (r.format === G.LR ? 'Pick the left team' : 'Make the wolf\'s pick') + ' above to count points.</div>';
    if (x.result === 'incomplete') return carry + '<div class="say">Not enough scores for points on this hole.</div>';
    var txt = { wolf: 'Wolf wins', others: 'The others win', push: 'Push, next hole is worth ×2', left: 'Left wins', right: 'Right wins', tie: 'Tie, no points' }[x.result];
    return carry + '<div class="say ' + (pts ? 'win' : '') + '"><b>' + txt + '</b>' + (r.format === G.LR ? ' (' + x.left + ' to ' + x.right + ')' : '') + (pts ? ': ' + pts : '') + '</div>';
  }
  function wolfPick(r, pg, h) {
    var x = pg.holes[h], w = x.wolf, cur = r.picks[h];
    if (x.pick && x.pick.partner !== w) return '<div class="say">🐺 <b>' + names(r, [w]) + '</b> is the wolf: ' + (x.pick.type === 'partner' ? 'with ' + names(r, [x.pick.partner]) : esc(cur)) + ' <button class="b" data-pick="" style="margin-left:6px">Change</button></div>';
    var no = h === 17 ? pg.holes[16].wolf : -1;
    return '<p>🐺 <b>' + names(r, [w]) + '</b> is the wolf. Playing:</p><div class="chips"><button class="b" data-pick="Blind Lone Wolf">Blind alone</button><button class="b" data-pick="Lone Wolf">Alone</button>' +
      r.players.map(function (p, i) { return i === w || i === no ? '' : '<button class="b" data-pick="' + esc(p.name) + '">With ' + esc(p.name) + '</button>'; }).join('') + '</div>' + (no >= 0 ? '<p class="mute">' + names(r, [no]) + ' was the wolf on 17, so can\'t be picked.</p>' : '');
  }
  function lrPick(r, pg, h) {
    var x = pg.holes[h];
    if (x.pick) { var L = x.pick.left, R = r.players.map(function (_, i) { return i; }).filter(function (i) { return L.indexOf(i) < 0; }); return '<div class="say">⬅️ <b>' + names(r, L) + '</b> against ➡️ <b>' + names(r, R) + '</b> <button class="b" data-pick="" style="margin-left:6px">Change</button></div>'; }
    return '<p>Tap the 2 players on the left:</p><div class="chips">' + r.players.map(function (p, i) { return '<button class="b' + (S.lr.indexOf(i) >= 0 ? ' sel' : '') + '" data-lr="' + i + '">' + esc(p.name) + '</button>'; }).join('') + '</div>';
  }

  function boardHtml(r, c) {
    var pos = 0, last = null, fin = r.status !== 'Active' ? '<div class="say win">This round is finished.</div>' : '';
    function place(v, i) { if (v !== last) { pos = i + 1; last = v; } return pos; }
    var dash = function (v) { return v === null ? '–' : v; };
    if (four(r.format)) return fin + '<div class="card"><table class="lb"><tr><th class="n">Player</th><th>Points</th><th>Gross</th><th>Net</th><th>Thru</th></tr>' + G.pointsGame(c, r).board.map(function (p, i) {
      return '<tr><td class="n">' + place(p.points, i) + '. <b>' + esc(p.name) + '</b> <span class="mute">hcp ' + p.hcp + '</span></td><td><b>' + p.points + '</b></td><td>' + dash(p.gross) + '</td><td>' + (p.net === null ? '–' : p.net + ' (' + G.vs(p.diff) + ')') + '</td><td>' + (p.thru || '–') + '</td></tr>'; }).join('') + '</table></div>';
    var bb = r.format === G.BB;
    return fin + '<div class="card"><table class="lb"><tr><th class="n">Team</th><th>To par</th><th>Net</th><th>Thru</th>' + (bb ? '<th>🍺</th>' : '<th>Hcp</th>') + '</tr>' + G.teamBoard(c, r).map(function (t, i) {
      return '<tr><td class="n">' + place(t.diff, i) + '. <b>' + esc(t.team) + '</b><br><span class="mute">' + esc(t.players.join(' & ')) + '</span></td><td><b>' + (t.diff === null ? '–' : G.vs(t.diff)) + '</b></td><td>' + dash(t.net) + '</td><td>' + (t.thru || '–') + '</td><td>' + (bb ? t.shotguns : t.hcp) + '</td></tr>'; }).join('') + '</table>' + (bb ? '<p class="mute">🍺 = shotguns, one for each hole over net par.</p>' : '') + '</div>';
  }

  function cell(v, par, st) {
    if (v === null) return '<td></td>'; var d = v === 'X' ? null : v - par, k = d === null || d === 0 ? '' : d <= -2 ? 'ea' : d === -1 ? 'bi' : d === 1 ? 'bo' : d === 2 ? 'db' : 'tr';
    return '<td><span class="g ' + k + '">' + (v === 'X' ? '–' : v) + '</span>' + (st > 0 ? '<span class="d">' + '•'.repeat(st) + '</span>' : '') + '</td>';
  }
  function tot(a) { var n = a.filter(function (x) { return typeof x === 'number'; }); return n.length ? G.sum(n) : ''; }
  function nines(first, rows) { // rows: [label, 18 cell htmls, 18 numbers, class]
    return [0, 9].map(function (s) {
      return '<table class="sc"><thead><tr><th class="n">Hole</th>' + Array.from({ length: 9 }, function (_, i) { return '<th>' + (s + i + 1) + '</th>'; }).join('') + '<th class="t">' + (s ? 'In' : 'Out') + '</th></tr></thead><tbody>' +
        first.concat(rows).map(function (x) { return '<tr class="' + (x[3] || '') + '"><td class="n">' + esc(x[0]) + '</td>' + x[1].slice(s, s + 9).join('') + '<td class="t">' + tot(x[2].slice(s, s + 9)) + '</td></tr>'; }).join('') + '</tbody></table>';
    }).join('');
  }
  function plain(a, cls) { return a.map(function (v) { return '<td class="' + (cls && v ? cls : '') + '">' + (v === null || v === undefined ? '' : v) + '</td>'; }); }
  function cardHtml(r, c) {
    var key = '<p class="mute">Circle = birdie, 2 circles = eagle. Square = bogey, 2 squares = double, red = triple or worse. Dot = handicap stroke.</p>', none = Array(18).fill('');
    function heads(p) { return [['Par', plain(G.parsFor(c, p.tee)), G.parsFor(c, p.tee), 'sub'], ['Index', plain(G.siFor(c, p.tee)), none, 'sub']]; }
    if (four(r.format)) {
      var pg = G.pointsGame(c, r), rows = [];
      r.players.forEach(function (p, i) {
        var par = G.parsFor(c, p.tee), si = G.siFor(c, p.tee), pts = pg.holes.map(function (x) { return x.pts[i]; });
        rows.push([p.name, p.holes.map(function (v, h) { var t = cell(v, par[h], G.strokes(pg.adj[i], si[h])); return pg.holes[h].wolf === i ? t.replace('<td', '<td class="wolf"') : pg.holes[h].pick && pg.holes[h].pick.left && pg.holes[h].pick.left.indexOf(i) >= 0 ? t.replace('<td', '<td class="wolf"') : t; }), p.holes]);
        rows.push(['points', plain(pts.map(function (v) { return v || ''; }), 'pt'), pts, 'sub']);
      });
      return '<div class="card">' + nines(heads(r.players[0]), rows) + '<p class="mute">Blue = ' + (r.format === G.WOLF ? 'the wolf' : 'left team') + ' on that hole.</p>' + key + '</div>';
    }
    return G.teams(r).map(function (t) {
      var scr = r.format === G.SCR, hs = Array.from({ length: 18 }, function (_, h) { var x = scr ? G.scrambleHole(c, t, h) : G.bestBall(c, t, h); return x ? x.net : null; });
      var rows = (scr ? [t.players[0]] : t.players).map(function (p) {
        var par = G.parsFor(c, p.tee), si = G.siFor(c, p.tee), hc = scr ? G.scrambleHcp(c, t.players[0], t.players[1]) : G.courseHcp(c, p);
        return [scr ? 'Team' : p.name, p.holes.map(function (v, h) { return cell(v, par[h], G.strokes(hc, si[h])); }), p.holes];
      });
      rows.push([scr ? 'Net' : 'Best net', plain(hs), hs, 'sub']);
      return '<div class="card"><h2>' + esc(t.name) + ' <span class="mute">' + esc(t.players.map(function (p) { return p.name; }).join(' & ')) + '</span></h2>' + nines(heads(t.players[0]), rows) + '</div>';
    }).join('') + key;
  }

  function infoHtml(r, c) {
    var on = r.status === 'Active', any = r.players.some(function (p) { return p.holes.some(function (v) { return v !== null; }); }) || r.picks.join('');
    var who = four(r.format) ? '<div class="card"><h2>Players</h2>' + r.players.map(function (p) { return '<p>' + esc(p.name) + ' ' + teeTag(c, p.tee) + ' <span class="mute">course hcp ' + G.courseHcp(c, p) + '</span></p>'; }).join('') + (on && !any ? '<button class="b" data-do="edit">Change players</button>' : '') + '</div>' :
      '<div class="card"><h2>Teams</h2>' + G.teams(r).map(function (t, i, all) {
        var none = t.players.every(function (p) { return p.holes.every(function (v) { return v === null; }); });
        return '<div class="p"><b>' + esc(t.name) + '</b><br>' + t.players.map(function (p) { return esc(p.name) + ' ' + teeTag(c, p.tee) + ' <span class="mute">course hcp ' + G.courseHcp(c, p) + '</span>'; }).join('<br>') + (on && none && all.length > 1 ? '<br><button class="b danger" style="margin-top:8px" data-rm="' + esc(t.name) + '">Remove team</button>' : '') + '</div>';
      }).join('') + (on ? '<button class="b" data-do="edit">Add a team</button>' : '') + '</div>';
    return '<div class="card"><h2>Round code</h2><p style="font-size:32px;font-weight:700;letter-spacing:4px;margin:0">' + esc(r.code) + '</p><p class="mute">' + esc(r.format) + ' · ' + esc(day(r.date)) + '</p><button class="b" data-do="share">Share link</button></div>' + who +
      '<div class="card"><h2>' + (on ? 'Finish or delete' : 'Reopen or delete') + '</h2>' + (S.admin ? '<label for="pw">Admin password</label><input id="pw" type="password" autocomplete="off"><div class="row" style="margin-top:10px"><button class="b" data-admin="' + (on ? 'finish' : 'reopen') + '">' + (on ? 'Finish round' : 'Reopen round') + '</button><button class="b danger" data-admin="del">Delete round</button></div><div id="ae"></div>' : '<button class="b" data-do="admin">Admin</button>') + '</div>';
  }

  /* ---- taps ---- */
  function setHole(h) { S.hole = h; S.draft = {}; S.lr = []; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var d = b.dataset, r = round(), c = r && COURSES[r.course];
    if (d.go) return go(d.go);
    if (d.open) return go('round', d.open);
    if (d.tab) { S.tab = d.tab; S.msg = ''; S.admin = false; render(); window.scrollTo(0, 0); return; }
    if (d.hole) { setHole(+d.hole); S.msg = ''; return render(); }
    if (d.team) { S.team = d.team; store('team.' + S.code, S.team); S.draft = {}; S.hole = null; return render(); }
    if (d.step || d.pu) {
      var slot = +(d.slot || d.pu), p = r.players.filter(function (x) { return x.slot === slot; })[0], v = shown(c, p, S.hole);
      S.draft[slot] = d.pu ? (v === 'X' ? G.parsFor(c, p.tee)[S.hole] : 'X') : Math.max(1, Math.min(20, v + +d.step));
      return render();
    }
    if ('pick' in d) { S.lr = []; push({ a: 'hole', code: S.code, hole: S.hole + 1, pick: d.pick }); return render(); }
    if (d.lr) {
      var i = +d.lr, at = S.lr.indexOf(i); if (at >= 0) S.lr.splice(at, 1); else S.lr.push(i);
      if (S.lr.length === 2) { push({ a: 'hole', code: S.code, hole: S.hole + 1, pick: S.lr.sort().map(function (k) { return r.players[k].name; }).join(' + ') }); S.lr = []; }
      return render();
    }
    if (d.rm) { if (!confirm('Remove ' + d.rm + ' from this round?')) return; b.disabled = true; return act({ a: 'removeTeam', code: S.code, team: d.rm }); }
    if (d.admin) {
      if (d.admin === 'del' && !confirm('Delete this round? It will be hidden from everyone.')) return;
      if (queue.some(function (q) { return q.code === S.code; })) { $('ae').innerHTML = '<div class="say bad">Some scores on this phone haven\'t sent yet. Wait for signal first.</div>'; return; }
      b.disabled = true; var pw = $('pw').value; $('pw').blur();
      return act({ a: 'admin', do: d.admin, code: S.code, pw: pw });
    }
    if (d.do === 'join') { var k = $('code').value.toUpperCase().trim(); if (k.length < 5) return toast('Enter the 5-letter code.'); $('code').blur(); return go('round', k); }
    if (d.do === 'make') return make(b);
    if (d.do === 'edit') { window.scrollTo(0, 0); return newForm(r); }
    if (d.do === 'admin') { S.admin = true; return render(); }
    if (d.do === 'share') {
      var url = location.origin + location.pathname + '#' + S.code;
      if (navigator.share) navigator.share({ title: 'Golf Scorer', text: 'Join our round (' + S.code + ')', url: url }).catch(function () {});
      else navigator.clipboard.writeText(url).then(function () { toast('Link copied.'); }, function () { toast(url); });
      return;
    }
    if (d.do === 'save') {
      var ps = mine(r), h = S.hole, sc = {}, beer = false;
      ps.forEach(function (q) { sc[q.slot] = shown(c, q, h); });
      push({ a: 'hole', code: S.code, hole: h + 1, scores: sc });
      var now = round();
      if (now.format === G.BB) { var bb = G.bestBall(c, G.teams(now).filter(function (t) { return t.name === S.team; })[0], h); beer = bb && bb.net > bb.par; }
      var nx = nextOpen(now, mine(now), h);
      var stay = four(now.format) && !now.picks[h]; setHole(stay ? h : nx === null ? h : nx); S.msg = '';
      toast(beer ? '🍺 SHOTGUN TIME, YOU SUCK 🍺' : 'Hole ' + (h + 1) + ' saved' + (stay ? '. It still needs ' + (now.format === G.LR ? 'the left team.' : 'the wolf\'s pick.') : nx === null ? '. All 18 are in.' : ''));
      render(); window.scrollTo(0, 0);
    }
  });
  function act(q) {
    call(q).then(function (x) {
      S.seq++; if (x.deleted) { try { localStorage.removeItem('golf.r.' + q.code); } catch (e) { } toast('Round deleted.'); return go('home'); }
      keep(x.round); S.admin = false; render(); if (q.a === 'admin') toast(q.do === 'finish' ? 'Round finished.' : 'Round reopened.');
    }, function (e) { var t = e.server ? e.message : 'No signal, so that didn\'t save. Try again.'; if ($('ae')) { $('ae').innerHTML = '<div class="say bad">' + esc(t) + '</div>'; document.querySelectorAll('[data-admin]').forEach(function (x) { x.disabled = false; }); } else { S.msg = t; render(); } });
  }
  document.addEventListener('input', function (e) { if (e.target.id === 'ft') F.team = e.target.value; });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!F) return;
    if (t.id === 'fc') { F.course = t.value; formPlayers(); } else if (t.id === 'ff') { F.format = t.value; formPlayers(); }
    else if (t.dataset.n) { F.sel[t.dataset.n].name = t.value; hint(); } else if (t.dataset.t) { F.sel[t.dataset.t].tee = t.value; hint(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'code') document.querySelector('[data-do=join]').click(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { poll(); if (S.view === 'home') refreshHome(); } });
  window.addEventListener('online', poll);
  window.addEventListener('hashchange', function () { var k = location.hash.slice(1).toUpperCase(); if (/^[A-Z]{5}$/.test(k) && k !== S.code) go('round', k); });
  setInterval(poll, 15000);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  var k = location.hash.slice(1).toUpperCase(); if (/^[A-Z]{5}$/.test(k)) go('round', k); else go('home');
  if (S.view === 'round') refreshHome();
})();
