#!/bin/sh
# The C++ and C tests with the address and undefined-behaviour sanitizers. The Rust code inside the library is not
# instrumented (it forbids unsafe code); the C interface and everything on the C and C++ side are, and the address
# sanitizer watches every allocation on both sides. usage: sh cpp/test/sanitize.sh <build folder>
set -e
here=$(cd "$(dirname "$0")/.." && pwd)
flags="-fsanitize=address,undefined -fno-sanitize-recover=all -fno-omit-frame-pointer -g"
cmake -S "$here" -B "$1" -DCMAKE_BUILD_TYPE=Debug "-DCMAKE_C_FLAGS=$flags" "-DCMAKE_CXX_FLAGS=$flags" \
  "-DCMAKE_EXE_LINKER_FLAGS=$flags"
cmake --build "$1" --parallel
ctest --test-dir "$1" --output-on-failure
