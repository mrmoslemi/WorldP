const $ = (q) => document.querySelector(q)
function ticks(count, r, major) {
  return Array.from(
    { length: count },
    (_, i) =>
      '<path transform="rotate(' + (360 * i) / count + ')" d="M0 -' + r + 'v' + (i % major ? 3 : 8) + '"/>',
  ).join('')
}
function legend(list, r) {
  return list
    .map((name, i) => {
      const a = (2 * Math.PI * i) / list.length
      return '<text x="' + r * Math.sin(a) + '" y="' + (-r * Math.cos(a) + 4) + '">' + name + '</text>'
    })
    .join('')
}
function rim(id) {
  return `<defs><radialGradient id="${id}"><stop stop-color="#21454b"/><stop offset="1" stop-color="#06171b"/></radialGradient></defs>
    <circle r="98" stroke="#ad8053" fill="url(#${id})"/><circle r="94" fill="none" stroke="#e9c083"/>`
}
export function instruments() {
  $('#clock').innerHTML =
    rim('varaFace') +
    `
    <g stroke="#c8a572" stroke-width=".75">${ticks(120, 91, 10)}</g>
    ${legend(['0', '90', '180', '270'], 72)}
    <circle r="61" fill="none" stroke="#a98a53"/>
    <g id="yearRing" stroke="#a18b5f" stroke-width=".53">${ticks(365, 59, 25)}<circle r="2" cy="-56" fill="#ffcd69"/></g>
    <path d="M-3 -63L0 -57 3 -63" fill="#efcf8b"/>
    <circle id="progress" r="51" fill="none" stroke="#72bdaf" stroke-width="2" pathLength="365" transform="rotate(-90)"/>
    <g id="sunJewel" fill="#ffda87"><circle cy="-88" r="9" opacity=".23"/><circle cy="-88" r="5"/></g>
    <text id="dayLabel" y="-20" class="dialLabel">DAY</text><text id="dayNumber" class="dialValue" y="12"></text>
    <text id="turnNumber" y="32"></text>`
  $('#rose').innerHTML =
    rim('roseFace') +
    `
    <g stroke="#c8a572" stroke-width=".9">${ticks(72, 91, 9)}</g>
    ${legend(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], 71)}
    <path d="M-5 -96L0 -86 5 -96" fill="#efcf8b"/>
    <g stroke="#987d56" fill="none"><circle r="58"/><path d="M-58 0H58M0-58V58M-41 -41 41 41M41 -41 -41 41"/></g>
    <g id="pin"><path d="M0 -61 -8 0 0 6 8 0Z" fill="#da6845"/><path d="M0 -61 -8 0 0 6" fill="#ffb28a"/>
    <path d="M0 61 -8 0 0 -6 8 0Z" fill="#96bcc2"/><path d="M0 61 -8 0 0 -6" fill="#5a8996"/></g>
    <circle r="15" fill="#b9daaa22" stroke="#f8eaca"/>
    <g id="air"><circle r="10.5" stroke="#c5fde5" stroke-width="1.7" fill="#486e64"/><circle cx="-3" cy="-4" r="3" fill="white"/></g>`
  return (dial, flat, north) => {
    $('#dayLabel').textContent = dial.day === 1 ? 'NOWRUZ' : 'DAY'
    $('#dayNumber').textContent = dial.day
    $('#yearRing').setAttribute('transform', 'rotate(' + (-360 * dial.turnDays) / 365 + ')')
    $('#turnNumber').textContent = (Math.floor(dial.phase * 1000) / 1000).toFixed(3) + '°'
    $('#progress').setAttribute('stroke-dasharray', dial.day + ' 365')
    $('#sunJewel').setAttribute('transform', 'rotate(' + dial.phase + ')')
    $('#pin').setAttribute('transform', 'rotate(' + (north ? 0 : 42) + ')')
    $('#air').setAttribute('transform', flat ? 'translate(0 0)' : 'translate(31 -23)')
    $('#status').textContent = flat ? (north ? 'Level · aligned' : 'Turn to north') : 'Level the base'
    $('#level').disabled = flat
    $('#align').disabled = north || !flat
    $('#level').textContent = flat ? 'Bubble centred' : 'Centre bubble'
    $('#align').textContent = north ? 'Needle aligned' : 'Align needle'
  }
}
