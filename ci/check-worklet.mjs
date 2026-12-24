// Run inside the built demo directory. Exercise the actual browser adapter
// without requiring an audio device or saving any audio.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const module = await WebAssembly.compile(readFileSync('engine.wasm'))
for (const sampleRate of [44100, 48000]) {
  let Processor
  runInNewContext(readFileSync('processor.js', 'utf8'), {
    sampleRate,
    AudioWorkletProcessor: class { port = {} },
    registerProcessor(name, ctor) {
      assert.equal(name, 'subosc')
      Processor = ctor
    },
  })
  const worklet = new Processor({ processorOptions: { module } })
  const send = data => worklet.port.onmessage({ data })
  const block = new Float32Array(128)
  function peak() {
    block.fill(NaN)
    assert.equal(worklet.process([], [[block]]), true)
    assert.ok(block.every(Number.isFinite))
    return Math.max(...block.map(Math.abs))
  }
  send({ type: 'controls', values: [0, 1000, 2, 1, 20, 40, 10, 0] })
  assert.equal(peak(), 0)
  send({ type: 'on', note: 60 })
  assert.ok(peak() > 0)
  send({ type: 'off', note: 60 })
  for (let i = 0; i < 8; i++) peak()
  assert.equal(peak(), 0)
  console.log('Worklet passed at', sampleRate, 'Hz')
}
