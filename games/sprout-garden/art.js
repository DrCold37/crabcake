/* Sprout Garden: sizes of the plant pictures, for each [width, height, where the stem stands], next to the tallest one.
   spots: where the parts are on the pictures of whole plants, in percent. Written by hand and by docs/sprout-source/make-art.py */
const SproutArt = {
  sunflower: [[0.223, 0.236, 0.541], [0.439, 0.742, 0.501], [0.377, 0.888, 0.55], [0.571, 1.0, 0.518]],
  bean: [[0.465, 0.426, 0.504], [0.656, 0.716, 0.505], [0.858, 0.897, 0.527], [0.996, 1.0, 0.616]],
  pumpkin: [[0.182, 0.158, 0.506], [0.387, 0.453, 0.463], [0.456, 0.787, 0.434], [0.462, 1.0, 0.654]],
  tomato: [[0.11, 0.219, 0.587], [0.306, 0.475, 0.476], [0.31, 0.935, 0.48], [0.359, 1.0, 0.474]],
  strawberry: [[0.201, 0.227, 0.533], [0.524, 0.454, 0.475], [0.908, 0.987, 0.495], [1.009, 1.0, 0.491]],
  carrot: [[0.3, 0.25, 0.5], [0.5, 0.5, 0.5], [0.6, 0.8, 0.5], [0.7, 1, 0.5]],
  milkweed: [[0.3, 0.25, 0.5], [0.5, 0.5, 0.5], [0.6, 0.8, 0.5], [0.7, 1, 0.5]],
  pine: [[0.3, 0.25, 0.5], [0.5, 0.5, 0.5], [0.6, 0.8, 0.5], [0.7, 1, 0.5]],
  sisters: [[0.3, 0.25, 0.5], [0.5, 0.5, 0.5], [0.6, 0.8, 0.5], [0.7, 1, 0.5]],
  spots: {"bean": {"ratio": 0.7, "at": {"root": [50, 85], "stem": [50, 60], "leaf": [30, 40], "pod": [70, 50]}}, "carrot": {"ratio": 0.5, "at": {"leaf": [50, 20], "carrot": [50, 70]}}, "pine": {"ratio": 0.7, "at": {"trunk": [50, 60], "needle": [30, 40], "cone": [70, 50]}}, "lab": {"ratio": 1, "at": {"petal": [20, 30], "stamen": [40, 40], "pistil": [50, 50]}}}
};
