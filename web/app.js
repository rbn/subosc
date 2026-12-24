const get = (id) => document.getElementById(id)
const power = get('power')
const status = get('status')
const wave = get('wave')
const canvas = document.querySelector('canvas')
const pen = canvas.getContext('2d')
let context, node, scope, animation
const held = new Map()
const keys = new Map()
const bindings = 'AWSEDFTGYHUJK'
const names = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B C'.split(' ')

function slider(group, name, min, max, step, initial, unit) {
  const label = document.createElement('label')
  const input = document.createElement('input')
  const value = document.createElement('span')
  Object.assign(input, { type: 'range', min, max, step, defaultValue: initial })
  input.setAttribute('aria-label', name)
  function refresh() {
    value.textContent = input.value + unit
    input.setAttribute('aria-valuetext', value.textContent)
  }
  input.oninput = () => {
    refresh()
    update()
  }
  refresh()
  label.append(name, value, input)
  get(group).append(label)
  return {
    read: () => input.valueAsNumber,
    reset: () => {
      input.value = initial
      refresh()
    },
  }
}

// Argument order matches controls() in engine.c.
const parameters = [
  slider('filter', 'Cutoff', 20, 12000, 10, 1000, ' Hz'),
  slider('filter', 'Resonance', 0.5, 5, 0.1, 2, ' Q'),
  slider('envelope', 'Attack', 1, 2000, 1, 100, ' ms'),
  slider('envelope', 'Decay', 1, 2000, 1, 500, ' ms'),
  slider('envelope', 'Sustain', 0, 100, 1, 40, '%'),
  slider('envelope', 'Release', 1, 3000, 1, 1000, ' ms'),
  slider('glide', 'Glide', 0, 1000, 5, 200, ' ms'),
]
function update() {
  node?.port.postMessage({
    type: 'controls',
    values: [wave.selectedIndex, ...parameters.map((p) => p.read())],
  })
}
wave.onchange = update
get('reset').onclick = () => {
  wave.selectedIndex = 1
  parameters.forEach((p) => p.reset())
  update()
}

function display() {
  const active = [...held.values()]
  for (const [note, key] of keys)
    key.classList.toggle('active', active.includes(note))
  const note = active.at(-1)
  get('pitch').textContent =
    note === undefined
      ? '—'
      : names[note - 60] +
        (note === 72 ? 5 : 4) +
        ' · ' +
        (440 * 2 ** ((note - 69) / 12)).toFixed(1) +
        ' Hz'
}
function press(id, note) {
  if (!node || context.state !== 'running' || held.has(id)) return
  held.set(id, note)
  node.port.postMessage({ type: 'on', note })
  display()
}
function release(id) {
  const note = held.get(id)
  if (!held.delete(id)) return
  if (![...held.values()].includes(note))
    node?.port.postMessage({ type: 'off', note })
  display()
}
function clearNotes() {
  held.clear()
  node?.port.postMessage({ type: 'clear' })
  display()
}
window.addEventListener('blur', clearNotes)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearNotes()
})
let whites = 0
for (const [i, letter] of [...bindings].entries()) {
  const key = document.createElement('button')
  key.textContent = letter
  key.setAttribute(
    'aria-label',
    names[i] + (i === 12 ? 5 : 4) + ' (' + letter + ')',
  )
  if (names[i].includes('♯')) {
    key.className = 'black'
    key.style.left = whites * 12.5 - 4 + '%'
  } else whites++
  key.onpointerdown = (e) => {
    if (e.button !== 0) return
    key.setPointerCapture(e.pointerId)
    press(e.pointerId, 60 + i)
  }
  key.onlostpointercapture =
    key.onpointercancel =
    key.onpointerup =
      (e) => release(e.pointerId)
  key.onkeydown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault()
      press(e.code, 60 + i)
    }
  }
  key.onblur = () => {
    release('Space')
    release('Enter')
  }
  keys.set(60 + i, key)
  get('keys').append(key)
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') clearNotes()
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target === wave)
    return
  const i = bindings.indexOf(e.code.slice(3))
  if (e.code.startsWith('Key') && i >= 0) press(e.code, 60 + i)
})
window.addEventListener('keyup', (e) => release(e.code))

const trace = new Float32Array(2048)
function draw() {
  if (scope) scope.getFloatTimeDomainData(trace)
  else trace.fill(0)
  const { width, height } = canvas
  pen.clearRect(0, 0, width, height)
  pen.strokeStyle = '#ff905e'
  pen.lineWidth = 3
  pen.beginPath()
  for (let i = 0; i < trace.length; i++)
    pen.lineTo((i * width) / (trace.length - 1), height * (0.5 - 2 * trace[i]))
  pen.stroke()
  if (scope) animation = requestAnimationFrame(draw)
}
draw()
function stop(message) {
  clearNotes()
  cancelAnimationFrame(animation)
  node?.disconnect()
  context?.close()
  context = node = scope = null
  draw()
  status.textContent = message
  power.textContent = 'Start audio'
}
power.onclick = async () => {
  if (context) return stop('Audio off')
  power.disabled = true
  status.textContent = 'Loading…'
  try {
    context = new AudioContext()
    const ctx = context
    if (!ctx.audioWorklet)
      throw Error('Use HTTPS or localhost with AudioWorklet support.')
    const [module] = await Promise.all([
      fetch('./engine.wasm').then(async (r) => {
        if (!r.ok) throw Error('Missing engine.wasm')
        return WebAssembly.compile(await r.arrayBuffer())
      }),
      ctx.resume(),
      ctx.audioWorklet.addModule('./processor.js'),
    ])
    node = new AudioWorkletNode(ctx, 'subosc', {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [1],
      processorOptions: { module },
    })
    node.onprocessorerror = () => {
      if (context === ctx) stop('Audio engine failed. Check the console.')
    }
    update()
    scope = ctx.createAnalyser()
    scope.fftSize = trace.length
    node.connect(scope).connect(ctx.destination)
    status.textContent = ctx.sampleRate / 1000 + ' kHz · Mono'
    power.textContent = 'Stop audio'
    draw()
  } catch (err) {
    console.error(err)
    stop(err.message)
  } finally {
    power.disabled = false
  }
}
