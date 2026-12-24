# subosc

A monophonic synthesizer written in C. The browser and Linux versions share the oscillator, low-pass filter, envelope, glide and note-priority code.

## Playing

Click **Start audio** at a low listening volume. Hold a key on the screen or use the computer keyboard. A S D F G H J K are the white keys from C4 to C5. W E T Y U are the black keys. Escape releases all notes. Stop audio closes the audio device.

## Experiments

- Choose a square wave, hold a key and sweep the cutoff. Watch the edges soften as the filter removes upper harmonics.
- Hold one key, then press another without letting go. Increase glide to hear how the pitch travels between them. Release the second key to return to the first.
- Increase the attack and release times to see how the envelope shapes the beginning and end of a note.

## How it works

An AudioWorklet calls the C engine through WebAssembly at the browser's sample rate. The oscilloscope reads the output with a Web Audio analyser. Drawing runs separately, so the display refresh rate does not set the audio timing. The keyboard plays one voice at a time. Hardware MIDI remains a native feature.

## Local build

With Emscripten active, run `make serve` from the repository root and open http://localhost:8000/. Use `make web` to build just the static files in `build/web/`. Remote hosting requires HTTPS. The original Linux build is still the default `make` target.
