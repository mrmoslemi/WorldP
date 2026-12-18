// Times in seconds are design assumptions for a staffed, line-of-sight exercise.
// Each post owns its own register. No character is copied from the original
// message to a remote register, even when the previous display was wrong.
export const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ '
export const timings = [
  { set: 12, read: 12, write: 9, check: 7 },
  { set: 8, read: 9, write: 8, check: 5 },
  { set: 5, read: 4, write: 8, check: 5 },
]
export const names = ['Start', 'End', 'Correct', 'Seal']
export const postName = (i) =>
  (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26))
export const show = (c) => (c === ' ' ? '␣' : c)
// Every detent sets six vertical pairs in parallel. The top aperture
// means 1 and the bottom means 0. No valid sign has a dark column.
const orderCount = 14
export const stops = alphabet.length + orderCount
export function encode(mode, n, control = false) {
  if (mode === 0) return [Math.floor(n / 9), Math.floor(n / 3) % 3, n % 3]
  if (mode === 1) return [n >> 3, n % 8]
  const word = (Number(control) << 5) | n
  return Array.from({ length: 6 }, (_, i) => {
    const bit = (word >> (5 - i)) & 1
    return [bit, 1 - bit]
  })
}
export function readBank(pairs) {
  if (pairs.length !== 6) return null
  let word = 0
  for (const pair of pairs) {
    if (pair.length !== 2) return null
    const [top, bottom] = pair
    if ((top !== 0 && top !== 1) || bottom !== 1 - top) return null
    word = 2 * word + top
  }
  const control = word >= 32,
    n = word & 31
  if (n >= (control ? orderCount : alphabet.length)) return null
  return { control, n }
}
export function decode(mode, values) {
  if (mode === 2) return readBank(values)?.n ?? null
  return values.reduce((n, v) => n * (mode === 0 ? 3 : 8) + v, 0)
}
function readSignal(mode, values, control) {
  if (mode !== 2) return { control, n: decode(mode, values) }
  const sign = readBank(values)
  if (!sign) throw Error('Unreadable mirror signal')
  return sign
}
// A vane on each provincial mast distinguishes commands (1) from letters (0).
// The two control vanes must agree. Number signs are 4 through 13 on that bank.
const commands = ['start', 'end', 'correct', 'seal']
function packet(kind, value) {
  let n =
    kind === 'letter'
      ? alphabet.indexOf(value)
      : kind === 'digit'
        ? 4 + Number(value)
        : commands.indexOf(kind)
  if (n < 0 || n > 26) throw Error('Unknown signal')
  return { control: kind !== 'letter', n }
}
function interpret(control, n) {
  if (!control) return { kind: 'letter', value: alphabet[n] }
  if (n >= 4) return { kind: 'digit', value: String(n - 4) }
  return { kind: commands[n], value: names[n] }
}
export function duration(mode, kind) {
  const { set, read, write, check } = timings[mode]
  return set + read * (commands.includes(kind) ? 3 : 1) + write + check
}
// Two desks alternate on Royal posts. The next sign can go up while
// the previous one is on paper. No post forwards an unchecked entry.
export function cadence(mode, kind = 'letter') {
  return duration(mode, kind) - (mode === 2 ? timings[2].write + timings[2].check - 3 : 0)
}
// Decode a copy in order. The position is carried on the line as two
// decimal signs. Only a verified seal commits a replacement to the ledger.
function receive(mode, sent) {
  let text = '',
    digits = '',
    repair = false,
    replacement = '',
    closed = false
  return sent.map((s) => {
    const { control, n } = readSignal(mode, s.angles, s.control)
    const { kind, value } = interpret(control, n)
    let change = null
    if (kind === 'start') {
      text = ''
      closed = false
    } else if (kind === 'end') closed = true
    else if (kind === 'correct') {
      repair = true
      digits = ''
      replacement = ''
    } else if (kind === 'digit') digits += value
    else if (kind === 'letter') {
      if (repair) replacement = value
      else text += value
    } else if (kind === 'seal') {
      const at = Number(digits) - 1
      if (!repair || digits.length !== 2 || !replacement || at < 0 || at >= text.length)
        throw Error('Incomplete amendment')
      change = { at, from: text[at], to: replacement }
      text = text.slice(0, at) + replacement + text.slice(at + 1)
      repair = false
    }
    return {
      control,
      n,
      ref: s.id,
      ready: s.done,
      text,
      change,
      closed,
      repair: s.repair,
      position: s.position,
    }
  })
}
function dispatch(mode, queue, slip) {
  let free = 0
  const { set, read, write } = timings[mode]
  return queue.map((item, id) => {
    let { control, n, repair, position } = item
    const fault = slip !== undefined && !repair && !control && position === slip
    if (fault) n = (n + 1) % alphabet.length
    const { kind, value } = interpret(control, n)
    const start = Math.max(free, item.ready)
    const shown = start + set
    const readAt = shown + (commands.includes(kind) ? 3 : 1) * read
    const done = start + duration(mode, kind)
    const release = start + cadence(mode, kind)
    free = release
    return {
      kind,
      value,
      n,
      control,
      repair,
      position,
      fault,
      ref: item.ref,
      angles: encode(mode, n, control),
      start,
      shown,
      readAt,
      written: readAt + write,
      release,
      done,
      id,
    }
  })
}
// The checker faces the rear of the NEXT post. A horizontal reflection
// reverses both the order of masts and the sign of a heading, but leaves
// heights and the upper/lower order within each mirror pair unchanged.
export function oppositeSide(mode, angles) {
  return angles
    .slice()
    .reverse()
    .map((v) => (mode === 1 ? (8 - v) % 8 : v))
}
function checkRepeats(mode, previous, next) {
  // An amendment originated by the next checker is not a repeat of
  // any upstream sign. Resume at the same ledger entry after its seal.
  return next
    .filter((s) => s.ref !== undefined)
    .map((s) => {
      const seen = oppositeSide(mode, s.angles)
      const { control, n } = readSignal(mode, oppositeSide(mode, seen), s.control)
      const decoded = interpret(control, n)
      const expected = previous[s.ref]
      return {
        sent: s.id,
        ref: s.ref,
        start: s.shown,
        noticed: s.readAt,
        done: s.release,
        seen,
        expected: expected.value,
        value: decoded.value,
        match: decoded.kind === expected.kind && decoded.value === expected.value,
      }
    })
}

// The upstream checker sees the rear of the next post. It may still be
// transmitting when the discrepancy is known. Finish the sign already on
// the mast, then give the five-sign repair priority over queued traffic.
export function plan(mode, hops, message, fault = null, lampDrill = false) {
  if (!message.length || message.length > 40 || [...message].some((c) => !alphabet.includes(c)))
    throw Error('Invalid dispatch')
  if (
    fault &&
    (!Number.isInteger(fault.post) ||
      fault.post <= 0 ||
      fault.post >= hops ||
      !Number.isInteger(fault.at) ||
      fault.at < 0 ||
      fault.at >= message.length)
  )
    throw Error('Select a forwarding post and letter')
  const rows = Array.from({ length: hops + 1 }, () => ({ sent: [], received: [], checks: [] }))
  let fix = null
  const origin = [packet('start'), ...[...message].map((c) => packet('letter', c)), packet('end')].map(
    (s, i) => ({ ...s, position: i - 1, ready: 0, repair: false }),
  )
  // A local failure is visible on the line but never becomes a ledger
  // entry. A keeper sees the dark port and a spare is prepared before retry.
  let outage = null
  if (lampDrill) {
    if (mode !== 2 || fault) throw Error('Run the Royal lamp drill separately')
    const attempt = dispatch(mode, origin.slice(0, 2))[1]
    const angles = attempt.angles.slice()
    angles[3] = [0, 0]
    if (readBank(angles) !== null) throw Error('Dark pair was accepted')
    const retry = attempt.release + 30
    outage = {
      ...attempt,
      angles,
      shutters: attempt.angles,
      invalid: true,
      value: '?',
      done: attempt.release,
      retry,
    }
    origin[1].ready = retry
  }
  function send(p, queue) {
    rows[p].sent = dispatch(mode, queue, fault?.post === p ? fault.at : undefined)
    rows[p + 1].received = receive(mode, rows[p].sent)
    if (p) rows[p - 1].checks = checkRepeats(mode, rows[p - 1].sent, rows[p].sent)
  }
  for (let p = 0; p < hops; p++) {
    send(p, p === 0 ? origin : rows[p].received)
    if (!p) continue
    const mismatch = rows[p - 1].checks.find((check) => !check.match)
    if (!mismatch) continue
    const wrong = rows[p].sent[mismatch.sent]
    const upstream = p - 1
    const expected = rows[upstream].sent[mismatch.ref]
    const noticed = wrong.readAt,
      ready = noticed + timings[mode].check
    const digits = String(wrong.position + 1).padStart(2, '0')
    const patch = [
      packet('correct'),
      packet('digit', digits[0]),
      packet('digit', digits[1]),
      packet('letter', expected.value),
      packet('seal'),
    ].map((s) => ({ ...s, ready, position: wrong.position, repair: true }))
    const queue = [...(upstream ? rows[upstream].received : origin)]
    const next = rows[upstream].sent.findIndex((s) => s.start >= ready)
    queue.splice(next < 0 ? queue.length : next, 0, ...patch)
    send(upstream, queue)
    send(p, rows[p].received)
    fix = {
      upstream,
      post: p,
      at: wrong.position,
      wrong: wrong.value,
      right: expected.value,
      noticed,
      displayed: wrong.shown,
      issued: rows[upstream].sent.find((s) => s.repair).start,
    }
  }
  const last = rows[hops - 1].sent
  if (fix) {
    fix.arrival = last.find((s) => !s.repair && s.kind === 'letter' && s.position === fix.at).done
    fix.resolved = last.find((s) => s.kind === 'seal').done
  }
  const end = last.at(-1).done
  const boundaries = rows.flatMap((r) =>
    r.sent.flatMap((s) => [s.start, s.shown, s.readAt, s.release, s.written, s.done]),
  )
  if (outage) boundaries.push(outage.start, outage.shown, outage.readAt, outage.release)
  const steps = [...new Set(boundaries)].sort((a, b) => a - b)
  return { mode, hops, message, rows, end, fix, steps, outage }
}
export function register(run, post, t) {
  const row = run.rows[post]
  if (!post) return { text: run.message, count: 0, change: null }
  const index = row.received.findLastIndex((r) => r.ready <= t)
  const entry = row.received[index]
  return { text: entry?.text || '', count: index + 1, change: entry?.change, closed: entry?.closed }
}
export function state(run, post, t) {
  const { mode, rows, hops } = run
  const sent = rows[post].sent
  const failure = run.outage
  const interrupted = failure && t >= failure.start && t < failure.release
  const prior =
    !post && failure && t >= failure.release && t < sent[1].release
      ? failure
      : sent.findLast((s) => s.release <= t)
  const outgoing = !post && interrupted ? failure : sent.find((s) => s.start <= t && t < s.release)
  const upstream = post ? rows[post - 1].sent : []
  const incoming = post === 1 && interrupted ? failure : upstream.findLast((s) => s.start <= t && t < s.done)
  const desks = upstream.filter((s) => s.readAt <= t && t < s.done)
  const pen = desks.find((s) => t < s.written)
  const sample = outgoing || incoming
  const watching = rows[post].checks.find((c) => c.start <= t && t < c.done)
  // The Royal handwheel selects letters first, then the fourteen orders.
  const setting = (sign) =>
    mode === 2
      ? [sign ? sign.n + (sign.control ? alphabet.length : 0) : 0]
      : sign?.angles || (mode === 0 ? [0, 0, 0] : [7, 1])
  const origin = setting(prior)
  const a = outgoing ? setting(outgoing) : origin
  const progress = outgoing ? Math.min(1, (t - outgoing.start) / timings[mode].set) : 0
  const f = progress ** 2 * (3 - 2 * progress)
  // Take the short arc across the zero detent of either rotary drive.
  const values = a.map((v, i) => {
    const span = mode === 1 ? 8 : stops
    const distance = v - origin[i]
    const delta = mode === 0 ? distance : distance - span * Math.round(distance / span)
    return origin[i] + f * delta
  })
  const log = register(run, post, t)
  const phase = (s) =>
    !s
      ? ''
      : t < s.shown
        ? 'Set'
        : t < s.readAt
          ? 'Read'
          : s.invalid
            ? 'Reject'
            : t < s.written
              ? 'Write'
              : 'Check'
  const receiving = phase(incoming)
  const complete = post === hops ? t >= run.end : t >= sent.at(-1).done
  const shown = !!outgoing && t >= outgoing.shown
  return {
    post,
    outgoing,
    incoming,
    sample,
    log,
    watching,
    receiving,
    phase: phase(sample),
    complete,
    values,
    position: sample?.position,
    shown,
    // Blank between signs, even when consecutive letters match.
    lights: mode === 2 && shown ? outgoing.angles : null,
    drumAngle: mode === 2 ? (-values[0] * Math.PI * 2) / stops : 0,
    control: !!outgoing?.control,
    desks,
    writing: !!pen,
    desk: pen ? pen.id % 2 : null,
    time: t,
    setting: outgoing && !shown,
  }
}
