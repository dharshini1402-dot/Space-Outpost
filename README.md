# Space Outpost (G0086)

**Keep the lights on out there.** Space Outpost is a small 2D strategy and survival game about keeping a damaged space station alive. Move through the service deck, reach the failing station consoles, and restore life support, reactor power, and the outpost hull before the situation gets worse.

The game runs in a modern web browser and uses HTML5 Canvas and JavaScript. It has two missions, resource meters, a score, keyboard controls, sound effects, restart controls, and win and lose conditions.

## The story

A systems failure has left Outpost 086 in trouble. Oxygen is leaking, the reactor is producing too little energy, and the hull has been damaged. You are the crew member sent to the service deck to stabilize the station. Every console you repair improves the outpost's chances of surviving.

## Missions

### Level 1 — First Light

Learn to move around the deck and repair the three station systems. There is no countdown, so you can take your time and get used to the controls. Complete all three objectives to stabilize the outpost and unlock the next mission.

### Level 2 — Last Signal

Respond to a red alert with **90 seconds** to spare. Moving debris crosses the service deck, and collisions damage station resources. Keep moving, avoid the hazards, and repair all three systems before time runs out.

## How to play

1. Open `index.html` in a modern web browser.
2. Move the astronaut around the deck to find the glowing consoles.
3. Walk close to a console until the repair prompt appears.
4. Press **Space** or **E** to repair it.
5. Repair oxygen, reactor energy, and the hull to complete the mission.

The objective counter shows your repair progress. A **Mission Complete** message appears when all three objectives are done. If a resource reaches zero, or the Level 2 timer expires, the outpost is lost. Use **Restart Mission** to try the current level again.

## Controls

| Input | Action |
| --- | --- |
| **W**, **A**, **S**, **D** | Move around the deck |
| **Arrow keys** | Move around the deck |
| **Space** or **E** | Repair a nearby console |
| **Click near the astronaut** | Interact with a nearby console |
| **Restart Mission** | Restart the current level |
| **Sound** | Turn sound effects on or off |
| **Sound setting** | Saved in this browser for your next visit |
| **Touch** | Tap near the astronaut to use a nearby console |
| **P** or **Escape** | Pause or resume the current mission |

## Station systems

- **Oxygen:** Life support and atmosphere. Repair the oxygen console to stop the leak.
- **Energy:** Reactor output and the station power grid. Repair the reactor to restore power.
- **Hull:** Structural integrity. Repair the hull console to seal the breach.

Unrepaired systems gradually lose resources. In Level 2, debris collisions also reduce the resources, so getting to the consoles safely matters.

## Score

Repairs earn points, and completing a mission adds a completion bonus. The finishing bonus rewards the resources remaining after Level 1 or the time left after Level 2.

## Win and lose conditions

- **Win:** Repair all three systems in the current mission.
- **Lose:** Any station resource reaches zero, or Level 2's timer reaches zero.

## Project files

```text
Space Outpost/
├── index.html   Game page and interface
├── style.css    Layout, colors, and responsive styling
├── script.js    Canvas drawing, controls, resources, scoring, and mission logic
└── README.md    Project and gameplay guide
```

## Built with

- HTML5
- HTML5 Canvas
- CSS
- Vanilla JavaScript

No build step or package installation is required. Open `index.html` to play locally.
