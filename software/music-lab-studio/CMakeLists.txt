cmake_minimum_required(VERSION 3.22)
project(MusicLabStudio VERSION 0.2.90 LANGUAGES C CXX OBJC OBJCXX)

# The engine lives outside the repository; build.sh fetches the pinned release and passes its path.
set(TRACKTION_DIR "" CACHE PATH "Checkout of tracktion_engine v3.2.0, with its JUCE submodule")
if(NOT EXISTS "${TRACKTION_DIR}/modules/juce/CMakeLists.txt")
  message(FATAL_ERROR "TRACKTION_DIR is not a tracktion_engine checkout. Run ./build.sh instead.")
endif()

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set_property(GLOBAL PROPERTY USE_FOLDERS YES)
add_subdirectory("${TRACKTION_DIR}/modules/juce" juce EXCLUDE_FROM_ALL)
add_subdirectory("${TRACKTION_DIR}/modules" tracktion EXCLUDE_FROM_ALL)

juce_add_gui_app(MusicLabStudio
  PRODUCT_NAME "Music Lab Studio"
  COMPANY_NAME "ClassroomOS"
  BUNDLE_ID "org.classroomos.musiclabstudio"
  ICON_BIG "${CMAKE_CURRENT_SOURCE_DIR}/icon.png"
  MICROPHONE_PERMISSION_ENABLED TRUE
  MICROPHONE_PERMISSION_TEXT "Music Lab Studio records from the audio input you choose."
  PLUGINHOST_AU TRUE)

file(GLOB STUDIO_SOURCES CONFIGURE_DEPENDS "${CMAKE_CURRENT_SOURCE_DIR}/src/*.cpp" "${CMAKE_CURRENT_SOURCE_DIR}/src/*.h")
target_sources(MusicLabStudio PRIVATE ${STUDIO_SOURCES})

target_compile_definitions(MusicLabStudio PRIVATE
  JUCE_PLUGINHOST_VST3=1
  JUCE_PLUGINHOST_AU=1
  JUCE_USE_CURL=0
  JUCE_WEB_BROWSER=0
  JUCE_MODAL_LOOPS_PERMITTED=1
  JUCE_STRICT_REFCOUNTEDPOINTER=1
  JUCE_APPLICATION_VERSION_STRING="$<TARGET_PROPERTY:MusicLabStudio,JUCE_VERSION>")

target_link_libraries(MusicLabStudio PRIVATE
  tracktion::tracktion_core
  tracktion::tracktion_engine
  tracktion::tracktion_graph
  juce::juce_audio_devices
  juce::juce_audio_processors
  juce::juce_audio_utils
  "${UPDATER}" "-framework AppKit" "-framework CryptoKit" "-framework Security")
target_link_directories(MusicLabStudio PRIVATE ${SWIFT_LIBS})
target_compile_options(MusicLabStudio PRIVATE -fno-aligned-allocation)
