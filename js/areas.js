/* Labels from the tunnel survey. x in metres from the North Portal, rounded to 50 m or so.
   AREAS cover the whole tunnel, end to end: what the rock is at rail level, and the special stretches. The rock borders are the survey's. How far each portal area reaches follows its table of ground conditions */
export const AREAS = [
  [0, 450, 'North Portal', 'Slope soil and weathered granite. The rock is thin here, so many muons get in.'],
  [450, 10300, 'Granite', 'One long body of granite from the Triassic, more than 200 million years old. Faults F1 and F2 cut through it.'],
  [10300, 11200, 'Slate', 'Granite meets slate in a contact zone. Fault F2-1 cuts through it.'],
  [11200, 12450, 'Chlorite schist', 'Old seabed rock, squeezed and changed. It ends at fault F3.'],
  [12450, 13450, 'Schist', 'Schist up to where the granite starts again. A road valley cuts deep in the middle.'],
  [13450, 15550, 'Granite', 'Granite again, dropping towards the South Portal.'],
  [15550, 15950, 'Shallowly buried tunnel section', 'Only a thin cover of weathered granite.'],
  [15950, 16389, 'South Portal', 'Slope soil and weathered granite, out to the tunnel mouth.']];
const fault = 'A fault, where the rock has slipped and cracked. Broken rock is lighter, so a few more muons get in.';
export const NAMES = [[5000, 'F1', fault], [9500, 'F2', fault], [10800, 'F2-1', 'The survey draws this fault with a dashed line, so it is less certain. ' + fault], [12450, 'F3', fault]];
export const PLACES = [[6070, 'Sungai Tanglir River', 'The river crosses above the tunnel in a valley.'], [6600, 'River', 'A second, unnamed stream crosses above the tunnel.'], [6950, 'Karak Expy', 'The Karak Expressway crosses above the tunnel here. After it, the ground climbs steadily.']];
export const VEIN = [[5800, 150], [5930, 192], [6080, 216]];                                    // quartz, x and height above the sea
/* places to jump to: each fault, river and road with 500 m on both sides */
export const SPOTS = [...NAMES, ...PLACES, ...(VEIN.length ? [[5950, 'Quartz vein', 'A band of quartz that comes up from below to the tunnel. It is drawn, but counted as granite because the two weigh almost the same.']] : [])].sort((a, b) => a[0] - b[0]).map(([x, n, d]) => [x - 500, x + 500, n, d, x]);
