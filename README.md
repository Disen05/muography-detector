# Muography detector

An interactive introduction to muography in three panels: absorption, scattering and a real railway tunnel.

Live page: https://disen05.github.io/muography-detector/

## Absorption

- Switch between two GM tubes, two scintillator plates and crossed x-y scintillator strips
- Change the gap, number of layers, size, tilt, light threshold and timing precision
- Add a lead wall and a water tank, and see what each one removes. The tank shows Cherenkov light and an energy histogram
- Click any track to follow that particle in nanoseconds
- Click a histogram bar to see what is in it, or copy the data as CSV
- Turn each selection cut on and off
- Find an object hidden in a hill from its muon picture, with adjustable densities

## Scattering

- Hide iron ore, iron, lead, water or nothing in a block, with 1 to 5 stacks of plates above and below, 2 to 6 plates each
- Turn the muon energy measurement on or off, change the strip width, and watch the picture of the inside build up
- Click a spot for its bending power, best matching material and density
- Compare the measured bend across the object with the prediction for a plain block, or compare the counts

## Real tunnel

- A 3D view of the mountain cut open along the tunnel. Place, drag and remove detector sets, look inside at one set at true size, or ride a muon down
- Lay 1 to 500 sets along the Genting Tunnel, or squeeze them into 4 km or 1 km
- Add up to 12 holes and move them, or let the page hide some and try to find them
- Plan a survey: how many spots, how far apart and how long, for the smallest hole you need to find
- Real tunnel surveys done with muons, and how the method compares with radar, seismic and drilling

The ground profile is approximate (about 20 m) and is not survey data. The holes are invented.

Everything is simulated. No real detector data is used. The end of the page lists which numbers come from published papers and which are placeholders.

## Files

- `index.html`: the page and its text
- `js/sim.js`: the physics (muon rate, angles, geometry, light, cuts). The constants are at the top
- `js/scene.js`: the 3D drawing
- `js/app.js`: sliders, histograms and the cut list
- `js/flux.js`: muons through rock (flux at every angle, range)
- `js/hill.js`: the hidden object game
- `js/panels.js`: switches between the panels
- `js/mcs.js`, `js/scatter.js`: scattering physics and picture, and its panel
- `js/tunnel3d.js`: the 3D view of the tunnel
- `js/tunnel-sim.js`, `js/tunnel.js`, `js/profile.js`: tunnel physics, its panel, and the ground heights
- `tools/check.mjs`: tests the physics against known formulas

## Run it on your own computer

    python3 -m http.server

Then open http://localhost:8000. To run the physics tests (needs Node.js):

    node tools/check.mjs

The 3D drawing uses [three.js](https://threejs.org) (MIT licence), loaded from jsDelivr.
