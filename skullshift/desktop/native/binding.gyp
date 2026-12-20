{
  "variables": { "sdk%": "<!(node -p \"process.env.STEAMWORKS_SDK || ''\")" },
  "targets": [
    {
      "target_name": "skullsteam",
      "sources": ["skullsteam.cc"],
      "include_dirs": ["<(sdk)/public"],
      "cflags_cc": ["-std=c++17", "-fexceptions"],
      "conditions": [
        ["OS=='linux'", {
          "libraries": ["-L<(sdk)/redistributable_bin/linux64", "-lsteam_api", "-Wl,-rpath,'$$ORIGIN'"]
        }],
        ["OS=='mac'", {
          "libraries": ["<(sdk)/redistributable_bin/osx/libsteam_api.dylib"],
          "xcode_settings": { "CLANG_CXX_LANGUAGE_STANDARD": "c++17", "OTHER_LDFLAGS": ["-Wl,-rpath,@loader_path"] }
        }],
        ["OS=='win'", {
          "libraries": ["<(sdk)/redistributable_bin/win64/steam_api64.lib"],
          "msvs_settings": { "VCCLCompilerTool": { "AdditionalOptions": ["/std:c++17"] } }
        }]
      ]
    }
  ]
}
