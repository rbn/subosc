// No DOM or scheduling timers here. The audio device asks for each block.
class Subosc extends AudioWorkletProcessor {
  constructor({ processorOptions }) {
    super()
    const imports = { env: { emscripten_notify_memory_growth() {} } }
    const engine = new WebAssembly.Instance(processorOptions.module, imports)
      .exports
    engine._initialize()
    const voice = engine.init(sampleRate)
    this.engine = engine
    this.samples = new Float32Array(
      engine.memory.buffer,
      engine.render(0),
      1024,
    )
    this.port.onmessage = ({ data }) => {
      switch (data.type) {
        case 'on':
          engine.synth_note_on(voice, data.note)
          break
        case 'off':
          engine.synth_note_off(voice, data.note)
          break
        case 'clear':
          engine.synth_all_notes_off(voice)
          break
        case 'controls':
          engine.controls(...data.values)
          break
      }
    }
  }

  process(_, outputs) {
    const channel = outputs[0][0]
    for (let start = 0; start < channel.length; start += this.samples.length) {
      const count = Math.min(this.samples.length, channel.length - start)
      this.engine.render(count)
      for (let i = 0; i < count; i++) channel[start + i] = this.samples[i]
    }
    return true
  }
}
registerProcessor('subosc', Subosc)
