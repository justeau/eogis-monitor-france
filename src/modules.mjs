// The files of the page, in the order in which they run.
// They are joined into one script, so a file can use every name declared in the files above it, and functions of all files.
export const MODULES = [
  'ui/helpers.js',
  'tools/texts.js',
  // Data: embedded in the page, then asked to public services
  'data/communes.js',
  'data/indicators.js',
  'data/requests.js',
  'data/services.js',
  'data/names.js',
  'data/places.js',
  // Map tools: measures and drawings
  'tools/geometry.js',
  'tools/notes.js',
  'tools/drawing.js',
  'tools/card.js',
  'tools/files.js',
  'tools/grid.js',
  'tools/start.js',
  // What can be shown
  'layers.js',
  'topics.js',
  // Panel on the right: contents
  'panel/parts.js',
  'panel/france.js',
  'panel/both.js',
  'panel/commune.js',
  'panel/place.js',
  'ui/state.js',
  // Map
  'map/style.js',
  'map/map.js',
  'map/areas.js',
  'map/images.js',
  'map/draw.js',
  // Moving around, and the frame of the panel
  'panel/navigation.js',
  'panel/panel.js',
  // Around the map
  'ui/side.js',
  'ui/legend.js',
  'ui/time-travel.js',
  'ui/source-list.js',
  'ui/search.js',
  'ui/appearance.js',
  // Starts the page
  'ui/start.js',
];
