# Vrindavan Dash — Divine Trails (native Android preview 0.1)
A separate Godot 4.8 native 3D game. The original browser version in the repository is not modified.

## Run
Open this directory with Godot 4.8, or run:
```sh
godot --headless --editor --path native-godot --import --quit
godot --path native-godot
godot --headless --path native-godot --script res://tests/smoke.gd
```

## Play
Swipe left/right to dodge, up to jump, down to slide. On desktop use WASD/arrow keys, Space, P/Escape, Enter.
Collect lotus coins and pick up shield, magnet or glide crystals. Shield absorbs one hit, magnet collects nearby coins, glide lifts the runner over obstacles.
Choose endless mode or a 500 m mission. Your local best score, coins and completed missions are saved to user storage. Three zones rotate as the run progresses: Vrindavan Gali, Nidhivan and Yamuna Ghat.

## Rendering
- An authored GLB with a deforming 16-joint skin and four baked animation clips (Idle, Run, Jump, Slide). Mesh, armature, accessories and animation generation are checked in.
- Mesh architecture, temples, pots, diya and trees; deterministic reusable 24 m chunks, MultiMesh instances grouped by geometry/material and pooled obstacle nodes.
- Original offline-generated stone, earth and timber albedo, tangent normal and roughness maps.
- Procedural sky, direct shadows, distance fog, filmic tonemapping and bloom; moving stage color transitions.
- Animated Yamuna shader, sky reflections and experimental half-resolution **planar reflection camera on High** only. Balanced/Low rely on sky reflectance. Directional aerial haze is not a full volumetric-fog simulation.
- Battery Saver/Balanced/High rendering-scale and shadow options. No background music or external runtime services. Original procedural short feedback effects.
- Jolt is selected as the engine's physics backend, while lane/jump collision and trajectory are deliberately handled by deterministic runner logic. No Terrain3D, voxel plugin, or navmesh is included: a three-lane endless runner does not need them.

## Android build
GitHub Actions workflow **Native Android test build** imports the game, runs the smoke tests, installs matching Godot Android templates and the Android build tools, exports a signed debug APK and publishes it as a downloadable workflow artifact. Open Actions -> latest successful run -> Artifacts -> Vrindavan-Dash-Native-Android. Extract the ZIP and install the APK on your phone.

The debug keystore is generated inside the runner; Android may require uninstalling an earlier build if it was signed with a different test key. Uninstalling clears local progress. This is not a Play Store AAB or release-signing configuration; do not upload it to Play Console.

Local export needs Godot Android export templates, OpenJDK 17, and Android SDK configured in editor settings:
```sh
mkdir -p native-godot/build
godot --headless --path native-godot --export-debug Android build/Vrindavan-Dash-Native.apk
```

## Rebuild authored assets
```sh
blender -b -P native-godot/tools/make_character.py
python3 native-godot/tools/make_materials.py
```
The generated GLB and maps are included, so these tools aren't required for ordinary gameplay or builds.

## Verification and limits
Godot 4.8 headless import, native scene initialization and 23 gameplay smoke checks passed locally. These checks cover lane movement, jump, slide, pickups, collision, mission completion, scene import, animation names, chunk recycling, UI state and pause. Headless mode does not verify visual output, actual frame rate, Android GPU drivers or touch latency. Test an APK on low/mid/high tier Android hardware before release. This is the first playable native iteration, not a photorealistic or finished commercial game.
