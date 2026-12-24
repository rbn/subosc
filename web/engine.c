#include "synth.h"

// One instrument per AudioWorkletNode. Keep all storage off the audio stack.
static Synth voice;
static float samples[1024];

Synth *init(float rate)
{
    voice = (Synth){
        .oscillator = {.sample_rate = rate, .waveform = WAVE_SAW},
        .envelope = {.sample_rate = rate, .state = ENV_IDLE},
        .gain = 0.12f,
    };
    filter_init(&voice.filter, rate, 1000.0f);
    return &voice;
}

void controls(int waveform, float cutoff, float q, float attack_ms,
              float decay_ms, float sustain, float release_ms, float glide_ms)
{
    voice.oscillator.waveform = waveform;
    filter_set_cutoff(&voice.filter, cutoff);
    filter_set_resonance(&voice.filter, q);
    voice.envelope.attack_seconds = attack_ms / 1000.0f;
    voice.envelope.decay_seconds = decay_ms / 1000.0f;
    voice.envelope.sustain_level = sustain / 100.0f;
    voice.envelope.release_seconds = release_ms / 1000.0f;
    voice.glide_seconds = glide_ms / 1000.0f;
}

float *render(int count)
{
    if (count < 0 || count > 1024)
        return 0;
    synth_render(&voice, samples, count);
    return samples;
}
