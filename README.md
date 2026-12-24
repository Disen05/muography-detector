# Muography detector

An interactive 3D introduction to muography. Simulated cosmic ray muons cross a small detector lying flat under open sky.

Live page: https://disen05.github.io/muography-detector/

## What you can do

- Switch between two GM tubes, two scintillator plates and crossed x-y scintillator strips
- Change the gap, number of layers, size, tilt, light threshold and timing precision
- Follow one particle in nanoseconds
- Click a histogram bar to see what is in it
- Turn each selection cut on and off

Everything is simulated. No real detector data is used. The end of the page lists which numbers come from published papers and which are placeholders.

## Files

- `index.html`: the page and its text
- `js/sim.js`: the physics (muon rate, angles, geometry, light, cuts). The constants are at the top
- `js/scene.js`: the 3D drawing
- `js/app.js`: sliders, histograms and the cut list
- `tools/check.mjs`: tests the physics against known formulas

## Run it on your own computer

    python3 -m http.server

Then open http://localhost:8000. To run the physics tests (needs Node.js):

    node tools/check.mjs

The 3D drawing uses [three.js](https://threejs.org) (MIT licence), loaded from jsDelivr.
