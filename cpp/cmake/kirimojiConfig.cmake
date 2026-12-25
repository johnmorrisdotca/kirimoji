# Found by find_package(kirimoji): the installed headers and library as kirimoji::kirimoji.
get_filename_component(_kirimoji_prefix "${CMAKE_CURRENT_LIST_DIR}/../../.." ABSOLUTE)
if(NOT TARGET kirimoji::kirimoji)
    add_library(kirimoji::kirimoji INTERFACE IMPORTED)
    if(WIN32 AND MSVC)
        set(_kirimoji_libraries "${_kirimoji_prefix}/lib/kirimoji_c.lib" ws2_32 userenv bcrypt ntdll advapi32 synchronization)
    else()
        include(CMakeFindDependencyMacro)
        find_dependency(Threads)
        find_library(_kirimoji_archive NAMES libkirimoji_c.a PATHS "${_kirimoji_prefix}/lib" "${_kirimoji_prefix}/lib64"
            NO_DEFAULT_PATH REQUIRED)
        set(_kirimoji_libraries "${_kirimoji_archive}" Threads::Threads ${CMAKE_DL_LIBS})
        if(UNIX AND NOT APPLE)
            list(APPEND _kirimoji_libraries m)
        endif()
    endif()
    set_target_properties(kirimoji::kirimoji PROPERTIES
        INTERFACE_INCLUDE_DIRECTORIES "${_kirimoji_prefix}/include"
        INTERFACE_LINK_LIBRARIES "${_kirimoji_libraries}"
        INTERFACE_COMPILE_FEATURES cxx_std_17)
endif()
