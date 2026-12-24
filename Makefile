c_files := \
	src/oscillator.c \
	src/file_io.c \
	src/main.c \
	src/miniaudio_impl.c \
	src/synth.c \
	src/envelope.c \
	src/scope.c \
	src/note.c \
	src/midi.c \
	src/event_queue.c \
	src/filter.c

h_files := \
	src/oscillator.h \
	src/file_io.h third_party/miniaudio.h \
	src/synth.h \
	src/envelope.h \
	src/scope.h \
	src/note.h \
	src/midi.h \
	src/event_queue.h \
	src/filter.h


CC = gcc
CFLAGS = -Wall -Wextra -std=c11 -D_POSIX_C_SOURCE=200809L -fdiagnostics-color=always

subosc: $(c_files) $(h_files)
	$(CC) $(CFLAGS) -I/usr/local/include $(c_files) -o subosc -L/usr/local/lib -lraylib -lGL -lm -lpthread -ldl -lrt -lX11 -lasound
.PHONY: clean
clean:
	rm -f subosc
	rm -rf build/web

# Only the portable signal path is shared. Browser I/O lives in web/.
WEB_CC ?= emcc
WEB_DIR := build/web
WEB_ENGINE := $(addprefix src/,synth.c note.c oscillator.c envelope.c filter.c)
WEB_EXPORTS := init controls render synth_note_on synth_note_off synth_all_notes_off

.PHONY: web serve
web: $(WEB_DIR)/engine.wasm
	cp web/README.md web/index.html web/app.js web/processor.js web/style.css $(WEB_DIR)/

$(WEB_DIR)/engine.wasm: web/engine.c $(WEB_ENGINE) $(WEB_ENGINE:.c=.h) Makefile
	mkdir -p $(WEB_DIR)
	$(WEB_CC) -std=c11 -Wall -Wextra -O2 -Isrc web/engine.c $(WEB_ENGINE) \
		--no-entry -sSTANDALONE_WASM $(foreach fn,$(WEB_EXPORTS),-Wl,--export=$(fn)) -o $@

serve: web
	python3 -m http.server 8000 --bind 127.0.0.1 --directory $(WEB_DIR)
