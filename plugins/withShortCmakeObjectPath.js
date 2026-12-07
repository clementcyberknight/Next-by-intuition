const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = 'Shorten CMake autolinked build subdirectories';

/**
 * Keeps CMake/Ninja paths well under Windows MAX_PATH (260 chars):
 * 1. Moves CMake staging directory to `C:/b` on Windows.
 * 2. Shortens `*_autolinked_build` subdirectory names and points `node_modules`
 *    through `C:/m` (NTFS junction to `node_modules`) in Android-autolinking.cmake.
 */
module.exports = function withShortCmakeObjectPath(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.contents.includes(MARKER)) {
      return mod;
    }

    const stagingSnippet = `
    if (System.getProperty('os.name').toLowerCase().contains('windows')) {
        externalNativeBuild {
            cmake {
                buildStagingDirectory file("C:/b")
            }
        }
    }`;

    mod.modResults.contents = mod.modResults.contents.replace(
      /(android\s*\{)/,
      `$1${stagingSnippet}`,
    );

    const hookSnippet = `
// ${MARKER} on Windows to avoid Ninja MAX_PATH (260) errors
tasks.matching { it.name == "generateAutolinkingNewArchitectureFiles" }.configureEach {
    doLast {
        if (!System.getProperty('os.name').toLowerCase().contains('windows')) return
        def cmakeFile = file("\${layout.buildDirectory.get().asFile}/generated/autolinking/src/main/jni/Android-autolinking.cmake")
        if (cmakeFile.exists()) {
            def idx = 0
            def txt = cmakeFile.text.replaceAll(/([A-Za-z0-9_]+_autolinked_build)\\)/) {
                idx++
                "a\${idx})"
            }
            if (file("C:/m").exists()) {
                def nmPath = file("\${rootDir}/../node_modules").canonicalPath.replace('\\\\', '/').replace(' ', '\\\\ ')
                txt = txt.replace(nmPath, "C:/m")
            }
            cmakeFile.text = txt
        }
    }
}
`;

    mod.modResults.contents += hookSnippet;
    return mod;
  });
};
