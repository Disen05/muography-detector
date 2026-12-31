# Muography detector

An interactive introduction to muography in three panels: absorption, scattering and the ECRL Genting Tunnel. This is not an official ECRL page.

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

- A lab bench with a rack, light guides and a table. Use angled stacks, a straight bench or four plain plates
- Hide iron ore, iron, lead, water or nothing in a block of rock, concrete, water, acrylic or sand
- Choose crossed strips, one-way strips or plates that only register a hit, and set the angle, tilt, size and gap
- Turn the muon energy measurement on or off, change the strip width, and watch the picture of the inside build up
- Click a spot for its bending power, best matching material and density
- Compare the measured bend across the object with the prediction for a plain block, or compare the counts

## ECRL tunnel

- A 3D view of the mountain cut open along the tunnel. Place, drag and remove detector sets, look inside at one set at true size, or ride a muon down
- Lay 1 to 500 sets along the Genting Tunnel, or squeeze them into 4 km or 1 km
- Add up to 12 holes as balls, boxes, cracks or your own drawing, or let the page hide some and try to find them
- Counting starts at zero and runs to 2 years, at a speed you choose. The falling muons follow the same clock
- Muons cross the real shape of the mountain on both sides of the tunnel, and each kind of rock on the way with its own density
- Jump to any rock type, fault, river or road along the tunnel
- See the muon flux along the tunnel from the Gaisser formula and from Guan et al. (2015)
- Plan a survey: how many spots, how far apart and how long, for the smallest hole you need to find
- Real tunnel surveys done with muons, and how the method compares with radar, seismic and drilling

The ground profile is approximate (about 20 m) and is not survey data. The land around it comes from NASA's SRTM heights, read through [Open Topo Data](https://www.opentopodata.org). The rock types, faults and labels follow the tunnel's geological survey, rounded. The densities are typical values, not measured in the tunnel. The holes are invented.

Everything is simulated. No real detector data is used. The end of the page lists which numbers come from published papers and which are placeholders.

## Files

- `index.html`: the page and its text
- `js/sim.js`: the physics (muon rate, angles, geometry, light, cuts). The constants are at the top
- `js/scene.js`: the 3D drawing
- `js/app.js`: sliders, histograms and the cut list
- `js/flux.js`: muons through rock (flux at every angle, range)
- `js/hill.js`: the hidden object game
- `js/panels.js`: switches between the panels
- `js/mcs.js`, `js/bench.js`, `js/scatter.js`: scattering physics and picture, the lab bench, and its panel
- `js/tunnel3d.js`: the 3D view of the tunnel
- `js/tunnel-sim.js`, `js/tunnel.js`: tunnel physics and its panel
- `js/gaisser.js`: muon flux along the tunnel
- `js/profile.js`, `js/ground.js`, `js/land.js`, `js/side.js`: heights of the ground, the rails and the land around
- `js/rock.js`, `js/areas.js`: kinds of rock with their densities, faults, and the labels along the tunnel
- `tools/check.mjs`: tests the physics against known formulas

## Run it on your own computer

    python3 -m http.server

Then open http://localhost:8000. To run the physics tests (needs Node.js):

    node tools/check.mjs

The 3D drawing uses [three.js](https://threejs.org) (MIT licence), loaded from jsDelivr.
