/* What the mountain is made of. One kind of rock everywhere for now. Add more kinds to TYPES and say where they are in rockAt, and the counts will follow */
export const TYPES = [['Rock', 2.65]], NT = TYPES.length, SURVEY = TYPES.map(t => t[1]), SPANS = [], FAULTS = [];
export const cover = () => [0, 0], rockAt = () => 0;
