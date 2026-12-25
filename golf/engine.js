/* Golf Scorer rules. No screen or network code in here, so it can be tested on its own.
   round = {course, format, players:[{slot, team, name, hcp, tee, holes:[18]}], picks:[18]}
   A hole is a number, 'X' (picked up) or null (not entered). */
(function (root) {
  var BB = '2-Person Net Best Ball', WOLF = 'Wolf', SCR = '2-Man Scramble', LR = 'Left-Right';

  function pyRound(x) { // halves go to the even number, same as the original app
    var f = Math.floor(x), d = x - f;
    return d < 0.5 ? f : d > 0.5 ? f + 1 : (f % 2 === 0 ? f : f + 1);
  }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function num(v) { return typeof v === 'number' ? v : null; }
  function teeOf(c, tee) { return c.tees[tee] || c.tees[Object.keys(c.tees)[0]]; }
  function parsFor(c, tee) { return c[teeOf(c, tee).par_key || 'par'] || c.par; }
  function siFor(c, tee) { return c[teeOf(c, tee).si_key]; }
  function courseHcp(c, p) { var t = teeOf(c, p.tee); return pyRound(p.hcp * (t.slope / 113) + (t.rating - sum(c.par))); }
  function strokes(h, si) { return Math.floor(h / 18) + (si <= ((h % 18) + 18) % 18 ? 1 : 0); }
  function scrambleHcp(c, a, b) {
    var x = courseHcp(c, a), y = courseHcp(c, b);
    return pyRound(0.35 * Math.min(x, y) + 0.15 * Math.max(x, y));
  }
  function vs(n) { return n > 0 ? '+' + n : n === 0 ? 'E' : String(n); }

  function teams(r) {
    var out = [], by = {};
    r.players.forEach(function (p) {
      if (!by[p.team]) { by[p.team] = { name: p.team, players: [] }; out.push(by[p.team]); }
      by[p.team].players.push(p);
    });
    return out;
  }

  // one hole for a best ball team, or null when nobody has a score
  function bestBall(c, t, h) {
    var best = null;
    t.players.forEach(function (p) {
      var g = num(p.holes[h]); if (g === null) return;
      var n = g - strokes(courseHcp(c, p), siFor(c, p.tee)[h]);
      if (!best || n < best.net) best = { net: n, par: parsFor(c, p.tee)[h], who: p.slot };
    });
    return best;
  }
  function scrambleHole(c, t, h) {
    var p = t.players[0], g = num(p.holes[h]); if (g === null) return null;
    return { net: g - strokes(scrambleHcp(c, p, t.players[1]), siFor(c, p.tee)[h]), par: parsFor(c, p.tee)[h] };
  }
  function teamBoard(c, r) {
    var scr = r.format === SCR;
    var rows = teams(r).map(function (t) {
      var net = 0, par = 0, thru = 0, shot = 0;
      for (var h = 0; h < 18; h++) {
        var x = scr ? scrambleHole(c, t, h) : bestBall(c, t, h);
        if (!x) continue;
        thru++; net += x.net; par += x.par; if (x.net > x.par) shot++;
      }
      return { team: t.name, players: t.players.map(function (p) { return p.name; }), thru: thru, net: thru ? net : null,
        diff: thru ? net - par : null, shotguns: shot, hcp: scr ? scrambleHcp(c, t.players[0], t.players[1]) : null };
    });
    return rank(rows, function (a, b) { return (a.diff === null ? 9999 : a.diff) - (b.diff === null ? 9999 : b.diff); });
  }
  function rank(rows, cmp) {
    return rows.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return cmp(a[0], b[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; });
  }

  // strokes in Wolf and Left-Right are off the lowest handicap in the group
  function groupHcps(c, r) {
    var full = r.players.map(function (p) { return courseHcp(c, p); }), lo = Math.min.apply(null, full);
    return { full: full, adj: full.map(function (x) { return x - lo; }) };
  }
  function holeNets(c, r, h, adj) {
    return r.players.map(function (p, i) { var g = num(p.holes[h]); return g === null ? null : g - strokes(adj[i], siFor(c, p.tee)[h]); });
  }

  function wolfIdx(n, h, cum16) { // h is 0-based
    if (h < 16) return h % 4;
    var o = rank(Array.from({ length: n }, function (_, i) { return i; }), function (a, b) { return cum16[a] - cum16[b]; });
    return h === 16 ? o[0] : o[1];
  }
  function parsePick(r, h) {
    var v = String((r.picks && r.picks[h]) || '').trim();
    if (!v) return null;
    if (r.format === LR) {
      var ids = v.split(' + ').map(function (n) { return r.players.findIndex(function (p) { return p.name === n.trim(); }); });
      return ids.length === 2 && ids[0] >= 0 && ids[1] >= 0 && ids[0] !== ids[1] ? { left: ids } : null;
    }
    if (/^blind/i.test(v)) return { type: 'blind' };
    if (/^lone( wolf)?$/i.test(v)) return { type: 'lone' };
    var i = r.players.findIndex(function (p) { return p.name === v; });
    return i < 0 ? null : { type: 'partner', partner: i };
  }
  function wolfHole(pick, w, nets, gross, pars, carry) {
    var pts = nets.map(function () { return 0; });
    function mult(i) { return gross[i] === null ? 1 : gross[i] <= pars[i] - 2 ? 3 : gross[i] === pars[i] - 1 ? 2 : 1; }
    var no = { pts: pts, result: 'incomplete', carry: carry };
    if (!pick || nets.filter(function (n) { return n !== null; }).length < 2) return no;
    var mine = pick.type === 'partner' ? [w, pick.partner] : [w];
    if (pick.type === 'partner' && pick.partner === w) return no;
    var win = { blind: 6, lone: 4, partner: 2 }[pick.type], lose = { blind: 3, lone: 2, partner: 3 }[pick.type];
    var A = [], B = [];
    nets.forEach(function (n, i) { if (n !== null) (mine.indexOf(i) >= 0 ? A : B).push(i); });
    if (!A.length || !B.length) return no;
    var a = Math.min.apply(null, A.map(function (i) { return nets[i]; })), b = Math.min.apply(null, B.map(function (i) { return nets[i]; }));
    if (a < b) { mine.forEach(function (i) { pts[i] = win * carry * mult(i); }); return { pts: pts, result: 'wolf', carry: 1 }; }
    if (a > b) { B.forEach(function (i) { pts[i] = lose * carry * mult(i); }); return { pts: pts, result: 'others', carry: 1 }; }
    nets.forEach(function (_, i) { if (mult(i) >= 2) pts[i] = mine.indexOf(i) >= 0 ? win : lose; });
    return { pts: pts, result: 'push', carry: 2 };
  }
  function lrHole(left, nets) {
    var pts = nets.map(function () { return 0; });
    if (!left || nets.some(function (n) { return n === null; })) return { pts: pts, result: 'incomplete' };
    var a = 0, b = 0;
    nets.forEach(function (n, i) { if (left.indexOf(i) >= 0) a += n; else b += n; });
    nets.forEach(function (_, i) { if ((left.indexOf(i) >= 0 && a < b) || (left.indexOf(i) < 0 && b < a)) pts[i] = 1; });
    return { pts: pts, result: a < b ? 'left' : b < a ? 'right' : 'tie', left: a, right: b };
  }
  function pointsGame(c, r) {
    var g = groupHcps(c, r), n = r.players.length, cum = r.players.map(function () { return 0; }), cum16 = cum, carry = 1, holes = [];
    for (var h = 0; h < 18; h++) {
      if (h === 16) cum16 = cum.slice();
      var nets = holeNets(c, r, h, g.adj), pick = parsePick(r, h), x;
      if (r.format === LR) x = lrHole(pick && pick.left, nets);
      else {
        var w = wolfIdx(n, h, h < 16 ? null : cum16);
        x = wolfHole(pick, w, nets, r.players.map(function (p) { return num(p.holes[h]); }),
          r.players.map(function (p) { return parsFor(c, p.tee)[h]; }), carry);
        x.wolf = w; x.mult = carry; carry = x.carry;
      }
      x.pick = pick; holes.push(x);
      x.pts.forEach(function (v, i) { cum[i] += v; });
    }
    var rows = r.players.map(function (p, i) {
      var gross = 0, net = 0, par = 0, thru = 0;
      for (var h = 0; h < 18; h++) {
        var s = num(p.holes[h]); if (s === null) continue;
        thru++; gross += s; net += s - strokes(g.full[i], siFor(c, p.tee)[h]); par += parsFor(c, p.tee)[h];
      }
      return { i: i, name: p.name, points: cum[i], gross: thru ? gross : null, net: thru ? net : null, diff: thru ? net - par : null, thru: thru, hcp: g.full[i] };
    });
    return { board: rank(rows, function (a, b) { return b.points - a.points; }), holes: holes, adj: g.adj, full: g.full };
  }

  root.Golf = { BB: BB, WOLF: WOLF, SCR: SCR, LR: LR, sum: sum, num: num, vs: vs, teeOf: teeOf, parsFor: parsFor, siFor: siFor, courseHcp: courseHcp,
    strokes: strokes, scrambleHcp: scrambleHcp, teams: teams, bestBall: bestBall, scrambleHole: scrambleHole, teamBoard: teamBoard, pointsGame: pointsGame,
    holeNets: holeNets, wolfHole: wolfHole, lrHole: lrHole };
  if (typeof module !== 'undefined') module.exports = root.Golf;
})(typeof window !== 'undefined' ? window : globalThis);
