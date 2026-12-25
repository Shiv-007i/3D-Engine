Box3D 0.1 at commit 804557e, https://github.com/erincatto/box3d (MIT, see LICENSE), compiled by us on 25 December 2026 with zig 0.17.1 (`pip install ziglang`):

`python -m ziglang cc -target wasm32-wasi -mexec-model=reactor -O3 -DNDEBUG -DBOX3D_DISABLE_SIMD -msimd128 -std=c17 -I box3d/include -I box3d/src -o box3d.wasm api.c box3d/src/*.c -lm -Wl,--strip-all`

546 KB, 0.23 MB packed. Its hand-written SIMD is off (it needs Emscripten); the compiler's own is on. One thread.
