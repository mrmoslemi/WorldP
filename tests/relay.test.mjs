import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  alphabet,
  stops,
  readBank,
  encode,
  decode,
  oppositeSide,
  plan,
  duration,
  cadence,
  timings,
  state,
  register,
  postName,
} from '../relay/protocol.js'

test('Heights, directions and mirror pairs decode from both viewing sides', () => {
  for (let mode = 0; mode < 3; mode++)
    for (let n = 0; n < 27; n++) {
      const angles = encode(mode, n)
      const rear = oppositeSide(mode, angles)
      assert.equal(decode(mode, angles), n)
      assert.equal(decode(mode, oppositeSide(mode, rear)), n)
    }
  assert.deepEqual(oppositeSide(1, [2, 7]), [1, 6])
  assert.equal(postName(25), 'Z')
  assert.equal(postName(50), 'AY')
})

test('Each letter waits for setting, reading, writing and checking. Both boundaries hold longer.', () => {
  for (let mode = 0; mode < 3; mode++) {
    const t = timings[mode],
      run = plan(mode, 5, 'BELL  A')
    assert.equal(duration(mode, 'letter'), t.set + t.read + t.write + t.check)
    for (const kind of ['start', 'end', 'correct', 'seal'])
      assert.equal(duration(mode, kind), duration(mode, 'letter') + 2 * t.read)
    for (let p = 0; p < run.hops; p++) {
      const { sent, received } = run.rows[p]
      assert.equal(sent[0].kind, 'start')
      assert.equal(sent.at(-1).kind, 'end')
      for (const [i, s] of sent.entries()) {
        assert.ok(i === 0 || s.start >= sent[i - 1].release)
        if (mode !== 2) assert.equal(s.release, s.done)
        else {
          assert.equal(s.release, s.readAt + 3)
          if (i >= 2) assert.ok(s.readAt >= sent[i - 2].done)
        }
        if (p) assert.ok(s.start >= received[i].ready)
        assert.equal(s.shown - s.start, t.set)
        assert.equal(s.written - s.readAt, t.write)
        assert.equal(s.done - s.written, t.check)
        assert.ok(state(run, p + 1, s.readAt).writing)
        assert.equal(register(run, p + 1, s.done - 0.01).count, i)
        assert.equal(register(run, p + 1, s.done).count, i + 1)
      }
    }
    assert.equal(register(run, 5, run.end).text, 'BELL  A')
    assert.equal(register(run, 5, run.end - 0.01).closed, false)
    assert.equal(register(run, 5, run.end).closed, true)
    assert.ok(run.rows.every((r) => r.checks.every((c) => c.match)))
  }
})

test('A can check B while sending the next letter and C can write while transmitting', () => {
  const run = plan(1, 10, 'WATER RISES', { post: 1, at: 0 })
  const { noticed, issued, arrival, resolved } = run.fix
  const a = state(run, 0, noticed),
    b = state(run, 1, noticed),
    c = state(run, 2, noticed)
  assert.ok(a.outgoing && a.watching)
  assert.equal(a.watching.expected, 'W')
  assert.equal(a.watching.value, 'X')
  assert.ok(!a.watching.match)
  assert.equal(b.outgoing.value, 'X')
  assert.equal(c.incoming.value, 'X')
  assert.ok(c.writing && c.outgoing)
  assert.ok(issued >= noticed + timings[1].check)
  assert.ok(arrival < resolved)
  assert.equal(register(run, 10, resolved).text[0], 'W')
  assert.equal(register(run, 10, arrival).text[0], 'X')
  assert.equal(register(run, 10, arrival - 0.01).text, '')
  assert.equal(register(run, 10, run.end).text, 'WATER RISES')
})

test('The control vane distinguishes an order from identical data arm angles', () => {
  const run = plan(1, 2, 'A')
  const [open, first] = run.rows[0].sent
  assert.deepEqual(open.angles, first.angles)
  assert.equal(state(run, 0, open.shown).control, true)
  assert.equal(state(run, 0, first.shown).control, false)
  assert.equal(state(run, 0, first.shown - 0.01).shown, false)
  assert.equal(state(run, 0, first.shown).shown, true)
})

test('An indexed amendment works before or after End, for any forwarding post, including spaces, 01 and 40', () => {
  const message = (alphabet + '  AAAAAAAAAAAA').slice(0, 40)
  for (const mode of [0, 1, 2])
    for (const post of [1, 2, 6, 9])
      for (const at of [0, 1, 25, 26, 27, 39]) {
        const run = plan(mode, 10, message, { post, at })
        const { fix, rows } = run
        assert.equal(fix.upstream, post - 1)
        assert.equal(rows.flatMap((r) => r.checks).filter((check) => !check.match).length, 1)
        for (const [i, row] of rows.entries()) {
          const patch = row.sent.filter((s) => s.repair)
          if (i >= post - 1 && i < 10) {
            assert.deepEqual(
              patch.map((s) => s.kind),
              ['correct', 'digit', 'digit', 'letter', 'seal'],
            )
            assert.equal(patch[1].value + patch[2].value, String(at + 1).padStart(2, '0'))
            assert.equal(patch[3].value, message[at])
          } else assert.equal(patch.length, 0)
          for (const [j, s] of row.sent.entries()) {
            if (j) assert.ok(row.sent[j - 1].release <= s.start)
            if (s.ref !== undefined) assert.ok(s.start >= row.received[s.ref].ready)
          }
          if (i > post) {
            const commit = row.received.find((s) => s.change)
            assert.equal(register(run, i, commit.ready - 0.01).text[at], fix.wrong)
            assert.equal(register(run, i, commit.ready).text[at], message[at])
          }
          assert.equal(register(run, i, run.end).text, message)
        }
        if (at === 39) assert.ok(rows[9].sent.find((s) => s.kind === 'end').done < fix.resolved)
      }
})
test('Short, long and single-letter runs and repeated scrubbing are deterministic', () => {
  for (const mode of [0, 1, 2])
    for (const hops of [2, 3, 50]) {
      const run = plan(mode, hops, 'Z', { post: hops - 1, at: 0 })
      assert.equal(register(run, hops, run.end).text, 'Z')
      const before = state(run, hops - 1, run.fix.noticed)
      state(run, hops - 1, run.end)
      assert.deepEqual(state(run, hops - 1, run.fix.noticed), before)
    }
  assert.throws(() => plan(1, 2, 'A', { post: 2, at: 0 }))
})

test('All 41 Royal detents produce distinct signs on both faces and reject failed shutters', () => {
  const signs = new Set()
  for (let i = 0; i < stops; i++) {
    const control = i >= alphabet.length
    const n = control ? i - alphabet.length : i
    const pairs = encode(2, n, control)
    const rear = oppositeSide(2, pairs)
    signs.add(JSON.stringify(pairs))
    assert.deepEqual(readBank(pairs), { control, n })
    assert.deepEqual(rear[5], control ? [1, 0] : [0, 1])
    assert.deepEqual(readBank(oppositeSide(2, rear)), { control, n })
    assert.equal(
      pairs.flat().reduce((a, b) => a + b),
      6,
    )
    for (let j = 0; j < 6; j++) {
      const fault = pairs.slice()
      fault[j] = [0, 0]
      assert.equal(readBank(fault), null)
      fault[j] = [1, 1]
      assert.equal(readBank(fault), null)
    }
  }
  assert.equal(signs.size, 41)
  assert.equal(readBank(encode(2, 27)), null)
  assert.equal(readBank(encode(2, 14, true)), null)
  assert.equal(readBank([]), null)
})

test('Royal masks the mirrors between identical letters and keeps it visible through the reading interval', () => {
  const run = plan(2, 5, 'AA Z')
  for (const s of run.rows[0].sent) {
    assert.equal(state(run, 0, s.shown - 0.01).lights, null)
    for (const t of [s.shown, s.readAt, s.release - 0.01]) {
      const f = state(run, 0, t)
      assert.deepEqual(readBank(f.lights), { control: s.control, n: s.n })
      const stop = Math.round((-f.drumAngle * stops) / (2 * Math.PI))
      assert.equal((stop + stops) % stops, s.n + (s.control ? alphabet.length : 0))
    }
    assert.equal(state(run, 0, s.release).lights, null)
  }
  const bad = plan(2, 5, 'WATER RISES', { post: 1, at: 0 })
  const checker = state(bad, 0, bad.fix.noticed)
  const repeat = state(bad, 1, bad.fix.noticed)
  assert.deepEqual(checker.watching.seen, oppositeSide(2, repeat.lights))
  assert.equal(checker.watching.match, false)
  assert.equal(register(bad, 5, bad.fix.resolved).text[0], 'W')
})

test('Parallel Royal lights shorten each sign and the same route without cutting the scribe or checker time', () => {
  for (const phase of ['write', 'check']) assert.equal(timings[2][phase], timings[1][phase])
  assert.equal(duration(2, 'letter'), 22)
  assert.equal(duration(2, 'start'), 30)
  const msg = 'WATER RISES'
  assert.equal(plan(1, 10, msg).end, 858)
  assert.equal(plan(2, 5, msg).end, 302)
  assert.equal(plan(2, 50, msg).end, 1652)
  for (const message of ['A', msg, 'A'.repeat(40)]) {
    for (const n of [2, 5, 10, 15, 50]) {
      const royal = plan(2, n, message)
      assert.ok(royal.end < plan(1, n, message).end)
      assert.ok(royal.end < plan(1, n * 2, message).end)
    }
  }
})

import {
  services,
  links,
  rangeBudget,
  lightNeeded,
  horizon,
  apparentMinutes,
  roster,
  booking,
  atNight,
} from '../relay/service.js'

test('Royal desks write alternating signs while the next setting starts. Verification gates each hop', () => {
  const run = plan(2, 9, 'WATER RISES')
  const [start, w, a] = run.rows[0].sent
  assert.equal(cadence(2), 12)
  assert.equal(cadence(2, 'end'), 20)
  assert.equal(a.start - w.start, 12)
  assert.ok(a.start < w.written)
  const f = state(run, 1, a.start)
  assert.equal(f.incoming.value, 'A')
  assert.equal(f.desks[0].value, 'W')
  assert.ok(f.writing)
  assert.equal(f.desk, 1)
  assert.equal(state(run, 1, a.readAt).desk, 0)
  assert.equal(register(run, 1, w.done - 0.1).text, '')
  assert.equal(register(run, 1, w.done).text, 'W')
  assert.ok(run.rows[1].sent[1].start >= w.done)
  assert.equal(start.release, 20)
  assert.equal(run.end, 422)
  for (const m of [1, 2]) {
    assert.ok(cadence(m) < cadence(m - 1))
    assert.ok(services[m].crew > services[m - 1].crew)
    assert.ok(links(m, 100) < links(m - 1, 100))
  }
})
test('Signal spacing is limited by visibility, lamp intensity and horizon', () => {
  assert.deepEqual(rangeBudget(20, 1000, 15).spans, [2, 6, 12])
  assert.ok(horizon(15) > 27 && horizon(15) < 28)
  assert.equal(Math.round(lightNeeded(12, 20)), 869)
  assert.ok(rangeBudget(10, 1000, 15).night < 9)
  assert.ok(rangeBudget(20, 300, 15).spans[2] < 12)
  assert.ok(rangeBudget(40, 4000, 1).spans[2] < 8)
  const valley = rangeBudget(20, 1000, 15, 4).spans
  assert.deepEqual(valley, [2, 4, 4])
  assert.ok(roster(200, 2, valley).people > roster().people)
  assert.equal(Math.round(lightNeeded(20, 20)), 8000)
  for (const [mode, s] of services.entries()) assert.ok(apparentMinutes(mode, s.km) >= 3)
})
test('Aaren shares sites, counts watch relief and keeps short village duties part-time', () => {
  const network = roster()
  assert.deepEqual(
    network.rows.map((r) => r.posts),
    [1400, 1498, 235],
  )
  assert.equal(network.sites, 2698)
  assert.equal(network.people, 47657)
  assert.equal(network.hours - roster(200, 1).hours, 5600)
  assert.equal(roster(0).sites, 1498)
  assert.equal(roster(0).rows[2].people, (235 * 12 * 4 * 7) / 6)
})
test('Late news goes immediately by fire, at sunrise by arm or at the next village call', () => {
  assert.equal(booking(2, 23, 400).wait, 0)
  assert.equal(booking(1, 23, 400).wait, 7 * 3600)
  assert.equal(booking(1, 17, 3700).wait, 13 * 3600)
  assert.equal(booking(0, 12, 400, 1).wait, 20 * 3600)
  assert.equal(booking(0, 12, 400, 2).wait, 3 * 3600)
  assert.ok(atNight(18 * 3600))
  assert.ok(!atNight(30 * 3600))
  for (const [mode, s] of services.entries()) {
    const n = links(mode, s.distances.at(-1))
    const sample = plan(mode, n, 'W'.repeat(40), { post: 1, at: 0 })
    assert.ok(booking(mode, 23, sample.end))
    assert.equal(register(sample, n, sample.end).text, sample.message)
  }
})
test('A failed forward lamp cannot be transcribed and is repeated after the spare is tested', () => {
  const run = plan(2, 9, 'AA W', null, true)
  const { outage } = run
  const bad = state(run, 0, outage.readAt)
  assert.equal(readBank(bad.lights), null)
  assert.equal(state(run, 1, outage.readAt).receiving, 'Reject')
  assert.ok(!state(run, 1, outage.readAt).writing)
  assert.equal(state(run, 0, outage.retry - 1).lights, null)
  const repeated = run.rows[0].sent[1]
  assert.equal(repeated.start, outage.release + 30)
  assert.equal(register(run, 1, repeated.done - 1).text, '')
  assert.equal(register(run, 1, repeated.done).text, 'A')
  assert.equal(register(run, 9, run.end).text, 'AA W')
  assert.ok(run.rows.every((r) => r.checks.every((c) => c.match)))
  assert.equal(run.end - plan(2, 9, 'AA W').end, 42)
  assert.throws(() => plan(1, 2, 'A', null, true))
})
