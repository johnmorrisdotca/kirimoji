# The library is Rust, built by cargo; C and C++ use it through include/kirimoji.h and kirimoji.hpp.
cmake_minimum_required(VERSION 3.21)
project(kirimoji VERSION 0.1.1 LANGUAGES C CXX
    DESCRIPTION "Japanese words: splits text into words with readings, furigana and dictionary forms")

include(GNUInstallDirs)
find_program(CARGO cargo REQUIRED)

set(model ${CMAKE_CURRENT_SOURCE_DIR}/../rust/models/m.bin.gz)
if(NOT EXISTS ${model})
    message(FATAL_ERROR "The model is not there: ${model}. See cpp/README.md.")
endif()

set(target_dir ${CMAKE_CURRENT_BINARY_DIR}/cargo)
if(WIN32 AND MSVC)
    set(library ${target_dir}/release/kirimoji_c.lib)
    set(system_libraries ws2_32 userenv bcrypt ntdll advapi32 synchronization)
else()
    set(library ${target_dir}/release/libkirimoji_c.a)
    find_package(Threads REQUIRED)
    set(system_libraries Threads::Threads ${CMAKE_DL_LIBS})
    if(UNIX AND NOT APPLE)
        list(APPEND system_libraries m)
    endif()
endif()

# cargo knows what has changed, so it is asked every time.
add_custom_target(kirimoji_cargo ALL
    COMMAND ${CARGO} build --release --manifest-path ${CMAKE_CURRENT_SOURCE_DIR}/Cargo.toml --target-dir ${target_dir}
    BYPRODUCTS ${library}
    VERBATIM)

add_library(kirimoji INTERFACE)
add_library(kirimoji::kirimoji ALIAS kirimoji)
add_dependencies(kirimoji kirimoji_cargo)
target_compile_features(kirimoji INTERFACE cxx_std_17)
target_include_directories(kirimoji INTERFACE ${CMAKE_CURRENT_SOURCE_DIR}/include)
target_link_libraries(kirimoji INTERFACE ${library} ${system_libraries})

option(KIRIMOJI_INSTALL "Add the install rules" ${PROJECT_IS_TOP_LEVEL})
option(KIRIMOJI_TESTS "Build the tests and the example" ${PROJECT_IS_TOP_LEVEL})

if(KIRIMOJI_INSTALL)
    install(FILES include/kirimoji.h include/kirimoji.hpp DESTINATION ${CMAKE_INSTALL_INCLUDEDIR})
    install(FILES ${library} DESTINATION ${CMAKE_INSTALL_LIBDIR})
    install(FILES LICENSE NOTICE.md DESTINATION ${CMAKE_INSTALL_DATADIR}/licenses/kirimoji)
    install(FILES cmake/kirimojiConfig.cmake cmake/kirimojiConfigVersion.cmake
        DESTINATION ${CMAKE_INSTALL_LIBDIR}/cmake/kirimoji)
endif()

if(KIRIMOJI_TESTS)
    enable_testing()
    add_executable(kirimoji_example example/example.cpp)
    target_link_libraries(kirimoji_example PRIVATE kirimoji::kirimoji)
    add_test(NAME example COMMAND kirimoji_example)

    set(warnings -Wall -Wextra -Wpedantic -Wconversion -Wsign-conversion -Wshadow -Wold-style-cast)
    if(MSVC)
        set(warnings /W4 /utf-8)
    endif()
    add_executable(kirimoji_test test/test.cpp test/test_c.c)
    target_link_libraries(kirimoji_test PRIVATE kirimoji::kirimoji)
    target_compile_options(kirimoji_test PRIVATE $<$<COMPILE_LANGUAGE:CXX>:${warnings}>)
    if(MSVC)
        target_compile_options(kirimoji_example PRIVATE /utf-8)
    endif()

    # With Node and the built JavaScript package at hand, the test compares with its results too.
    find_program(NODE node)
    set(results)
    if(NODE AND EXISTS ${CMAKE_CURRENT_SOURCE_DIR}/../dist/index.js AND EXISTS ${CMAKE_CURRENT_SOURCE_DIR}/../models/m.bin.gz)
        set(results ${CMAKE_CURRENT_BINARY_DIR}/vectors.txt)
        add_test(NAME vectors COMMAND ${NODE} ${CMAKE_CURRENT_SOURCE_DIR}/../scripts/native-vectors.mjs bytes ${results})
        set_tests_properties(vectors PROPERTIES FIXTURES_SETUP vectors)
    endif()
    add_test(NAME kirimoji COMMAND kirimoji_test ${model} ${results})
    if(results)
        set_tests_properties(kirimoji PROPERTIES FIXTURES_REQUIRED vectors)
    endif()
endif()
