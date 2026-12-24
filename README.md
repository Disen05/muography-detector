# Muography detector

An interactive 3D introduction to muography. Simulated cosmic ray muons cross a small detector lying flat under open sky.

Live page: https://disen05.github.io/muography-detector/

## What you can do

- Switch between two GM tubes, two scintillator plates and crossed x-y scintillator strips
- Change the gap, number of layers, size, tilt, light threshold and timing precision
- Add a lead wall and a water tank, and see what each one removes. The tank shows Cherenkov light and an energy histogram
- Click any track to follow that particle in nanoseconds
- Click a histogram bar to see what is in it, or copy the data as CSV
- Turn each selection cut on and off
- Find an object hidden in a hill from its muon picture, with adjustable densities

Everything is simulated. No real detector data is used. The end of the page lists which numbers come from published papers and which are placeholders.

## Files

- `index.html`: the page and its text
- `js/sim.js`: the physics (muon rate, angles, geometry, light, cuts). The constants are at the top
- `js/scene.js`: the 3D drawing
- `js/app.js`: sliders, histograms and the cut list
- `js/flux.js`: muons through rock (flux at every angle, range)
- `js/hill.js`: the hidden object game
- `tools/check.mjs`: tests the physics against known formulas

## Run it on your own computer

    python3 -m http.server

Then open http://localhost:8000. To run the physics tests (needs Node.js):

    node tools/check.mjs

The 3D drawing uses [three.js](https://threejs.org) (MIT licence), loaded from jsDelivr.
