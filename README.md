<p align="center"><img src="Longhaul-logo.svg" width="280" alt="Longhaul"></p>

# Longhaul · Maharashtra truck simulator

**[Play on GitHub Pages](https://krushnaprakash01.github.io/longhaul/)** · **[Play on itch.io](https://krushna1.itch.io/longhaul-maharashtra)** · [Route distances](ROUTES.md) · [Driving controls](#driving-controls) · [Build a release](#one-build-for-both-sites)

Take an 18-tonne load through a monsoon, reverse under a trailer at a depot or spend ten minutes learning a ghat descent. Longhaul is a browser driving game set in Maharashtra. You drive on the left, watch the trailer in your mirrors and manage diesel, tolls and braking on the way to the next bay.

**V31** starts you at Krishna Transport. Start the engine with **E**, drive through the gate and take a load from Shegaon to Akola. Watch the route signs for expressway ramps and rough village roads. Rain and the weight of your load affect grip and braking.

The Deccan cab has animated hands, working mirrors and a right-hand driving position. Press **P** for the centered pause menu and Photo Mode. The game requires WebGL 2. Frame rate varies by device, weather and traffic.

## Choose a first drive

| Try this | Start here | What to watch |
|---|---|---|
| Mountain driving | Pune → Free drive from → Ghat road → Free drive | Press C for the cockpit. From clear weather, press Y twice for heavy rain. Follow the 40 km/h signs. |
| Fuel and tolls | Akola → Free drive | Press E to start. Leave the depot and stop in the green fuel bay. Refuel with F. Rejoin the highway and watch the FASTag deduction. |
| Freight | Choose a departure depot and start a delivery | Check the destination and payout. Press E, follow the GPS and park straight in the marked unloading bay. Use K when a job prompts you to couple. |
| A short route | Start at Khamgaon | Watch the road signs and use both mirrors before moving across a lane. |

On a phone, turn the screen sideways and use one thumb for steering and the other for Gas or Brake. Open Pause for weather, fuel and wiper controls. On itch.io, select **Run game** first.

> Starting a new drive replaces the saved trip. Resume on the same device, site and browser with local storage enabled. The itch.io game and GitHub Pages have separate saves. Switching between them will not transfer a trip.

## Driving controls

| Action | Keyboard |
|---|---|
| Accelerate and steer | W, A, D or the corresponding arrows |
| Brake | S, ↓ or Space |
| Change direction while stopped | R |
| Switch automatic and manual gearbox | M |
| Shift down or up | [ and ] |
| Engine brake · engine switch | I · E |
| Camera · horn | C or V · hold H |
| Left and right indicators | Q and X |
| Time of day · lights | N · L |
| Weather · wipers | Y · B |
| Refuel · stop for a meal or rest | F · O at a suitable stop |
| Couple trailer when prompted | K |
| Pause and resume | P or Escape |

### Touch driving

Tap the power icon to start a parked truck. Turn the steering rim with one thumb and hold Gas with the other. Dragging sideways from the hub also steers. Release the wheel to centre it. Tap the camera to cycle through views while driving.

In a forward gear, hold Brake to stop. Keep holding for 0.65 seconds at rest to back up. Release to brake and return to first gear at rest. The gear button still allows a separate manual direction change while stopped. Keyboard braking never selects reverse.

The three-line button opens indicators, lights, wipers, weather, time, gearbox, engine braking, service stops, fuel, jobs and trailer coupling. Turn on **Touch controls** in **Pause → Settings** to try these controls on a desktop.

### How ghat steering works

In **Pause → Settings**, look for **Ghat steering assist**. On marked ghat sections in forward gears, hold A or D to move across the carriageway. Release to keep the chosen line through the bend. Nearby overtaking traffic can make the assist hold its current line. Check the mirrors and wait for a gap. Brake for traffic and take over when the ghat ends. Reverse steering stays manual.

Open **Pause → Trip & performance** after a difficult corner. Last contact distinguishes a cab strike from a trailer strike. Compare average FPS with the lowest second to spot brief slowdowns.

## Roads and performance

The 14 reference legs add up to about 2,022 km. Their distances come from routing data. The bends, work zones, buildings and scenery are fictional. Detours and parking change the distance you actually drive. See [the route notes](ROUTES.md) for the waypoints, elevation sampling and limitations.

Start with **Auto** graphics. On integrated graphics try **Low** and 720p, then the 540p fallback if needed. Higher render heights increase GPU work. If the screen stays blank, check for WebGL 2 support and hardware acceleration. If audio is silent, interact with the game and check the master volume and mute setting.

## Run the source locally

Use Node.js 24 from the repository root. The browser modules and model are included. Serving the game, bundling it and running the simulation checks need no package installation.

```sh
node server.mjs 4192
```

Open [localhost](http://127.0.0.1:4192/) and leave the server running. In a second terminal, check the served modules or build a self-contained copy.

```sh
node tools/offline.mjs
node tests/v30.mjs
node tools/test-local.mjs 4192
```

The bundler writes `Play Longhaul.html`. Open it directly to play offline. Changes to the editable source require a new bundle. The V30 simulation checks cover two rigs on three wet 2.4 km ghat sections. They do not measure rendering performance.

| Area | Files |
|---|---|
| Browser entry and menu | `index.html`, `style.css`, `src/main.js`, `src/ui/` |
| Steering, collisions and jobs | `src/sim/`, `src/traffic/`, `src/missions/` |
| Landscape, cab and weather | `src/world/`, `src/vehicle/`, `src/cameras/`, `src/render/` |
| Local progress and sound | `src/save.js`, `src/audio/`, `assets/` |
| Runtime libraries | `vendor/` |
| Development and regression checks | `tools/`, `tests/` |
| Published game | `docs/index.html` |

## One build for both sites

Use the same release number for the source commit, Pages build and itch.io ZIP. For example, to build V31 in PowerShell, run the following from the repository root.

```powershell
./tools/release.ps1 -Version 31
```

1. The script bundles the game, runs every test file, creates `Longhaul-Web-31.zip` and extracts it to verify the SHA-256 of its single entry. It copies that verified HTML to `docs/index.html` and prints both hashes. The ZIP and HTML have different hashes because the ZIP is compressed.
2. Test the build locally. Check a wet ghat, reversing, the pause menu and a restored trip in a separate browser profile. Update the release notes and review the staged files.
3. Commit the source and generated Pages file together. Push to `main`. GitHub Pages should serve `/docs` from that branch. Keep the ZIP out of Git.
4. Upload that exact ZIP in the itch.io editor. Select it for browser play, hide the previous version as a backup, preserve free public access and save the updated version note.
5. Run both public games and verify a feature unique to the release. If either deployment fails, retain the previous artifact and align both sites before announcing the release.

Publishing to itch.io is a separate manual step. The build script never authenticates or uploads anything.

## Credits and reuse

- Three.js 0.180.0 and the included loader, reflector and geometry helpers are covered by the [Three.js MIT notice](vendor/LICENSE). Local import paths support the bundled game.
- The truck, interior and trailer were generated for Longhaul with `tools/build.mjs`. Regenerating that GLB requires the pinned Three.js package. The original model may be used, modified and redistributed with or without attribution. Traffic vehicles, road geometry and textures are generated for the game.
- The instrumental and diesel loops were made for Longhaul with OpenAI Sound. The Web Audio mixer adds synthesized effects. The project was developed with Codex.
- Selected driving distances use [OSRM](https://project-osrm.org/) and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Modified elevation samples use [Open-Meteo](https://open-meteo.com/en/docs/elevation-api) and Copernicus DEM GLO-90 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The Three.js license applies to its own files. No blanket license is granted here for the rest of the game.
