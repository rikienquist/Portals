/* Course data: par, stroke index, slope and rating for each tee. */
var COURSES = {
 "Woodside Golf Course": {
  "holes": 18,
  "par": [
   4,
   4,
   3,
   4,
   4,
   4,
   3,
   4,
   5,
   4,
   4,
   3,
   5,
   3,
   4,
   4,
   4,
   4
  ],
  "par_ladies": [
   4,
   4,
   3,
   5,
   4,
   4,
   3,
   4,
   5,
   4,
   4,
   3,
   5,
   3,
   4,
   4,
   4,
   4
  ],
  "si_mens": [
   13,
   1,
   11,
   3,
   15,
   7,
   17,
   9,
   5,
   16,
   2,
   14,
   6,
   18,
   12,
   10,
   4,
   8
  ],
  "si_ladies": [
   13,
   3,
   15,
   7,
   9,
   5,
   17,
   11,
   1,
   16,
   6,
   14,
   2,
   18,
   12,
   8,
   4,
   10
  ],
  "tees": {
   "Black": {
    "color": "#222222",
    "text": "white",
    "slope": 122,
    "rating": 68.9,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Blue": {
    "color": "#1a3a8a",
    "text": "white",
    "slope": 117,
    "rating": 67.3,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Blue|White": {
    "color": "#4a6fa5",
    "text": "white",
    "slope": 114,
    "rating": 67.3,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "White": {
    "color": "#f0f0f0",
    "text": "black",
    "slope": 110,
    "rating": 64.8,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "White|Silver": {
    "color": "#b0b0b0",
    "text": "white",
    "slope": 120,
    "rating": 67,
    "si_key": "si_ladies",
    "par_key": "par_ladies"
   },
   "Silver": {
    "color": "#888888",
    "text": "white",
    "slope": 110,
    "rating": 63.6,
    "si_key": "si_ladies",
    "par_key": "par_ladies"
   }
  }
 },
 "Applecreek Golf Course": {
  "holes": 18,
  "par": [
   5,
   3,
   4,
   5,
   4,
   3,
   5,
   4,
   4,
   4,
   4,
   5,
   3,
   4,
   3,
   4,
   4,
   4
  ],
  "si_mens": [
   6,
   16,
   14,
   2,
   8,
   18,
   4,
   10,
   12,
   5,
   3,
   1,
   17,
   13,
   15,
   11,
   9,
   7
  ],
  "tees": {
   "Black": {
    "color": "#222222",
    "text": "white",
    "slope": 138,
    "rating": 72.5,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Blue": {
    "color": "#1a3a8a",
    "text": "white",
    "slope": 133,
    "rating": 70.5,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Combo": {
    "color": "#4a6fa5",
    "text": "white",
    "slope": 127,
    "rating": 68.7,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "White": {
    "color": "#f0f0f0",
    "text": "black",
    "slope": 119,
    "rating": 66.4,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "White (L)": {
    "color": "#f0f0f0",
    "text": "black",
    "slope": 129,
    "rating": 72.2,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Red": {
    "color": "#c83020",
    "text": "white",
    "slope": 113,
    "rating": 67.5,
    "si_key": "si_mens",
    "par_key": "par"
   }
  }
 },
 "Water Valley Golf Course": {
  "holes": 18,
  "par": [
   4,
   3,
   4,
   5,
   4,
   4,
   5,
   4,
   3,
   4,
   4,
   4,
   3,
   5,
   4,
   3,
   4,
   5
  ],
  "si_mens": [
   1,
   17,
   15,
   3,
   9,
   7,
   13,
   5,
   11,
   14,
   18,
   2,
   10,
   6,
   16,
   12,
   8,
   4
  ],
  "si_ladies": [
   1,
   17,
   15,
   9,
   11,
   3,
   7,
   5,
   13,
   8,
   10,
   6,
   14,
   12,
   18,
   16,
   2,
   4
  ],
  "tees": {
   "Black": {
    "color": "#222222",
    "text": "white",
    "slope": 133,
    "rating": 72.7,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Blue": {
    "color": "#1a3a8a",
    "text": "white",
    "slope": 128,
    "rating": 71.1,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Blue/White": {
    "color": "#4a6fa5",
    "text": "white",
    "slope": 126,
    "rating": 70.3,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "White": {
    "color": "#f0f0f0",
    "text": "black",
    "slope": 124,
    "rating": 69.6,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Silver": {
    "color": "#888888",
    "text": "white",
    "slope": 117,
    "rating": 65.3,
    "si_key": "si_ladies",
    "par_key": "par"
   },
   "Blue/White (L)": {
    "color": "#4a6fa5",
    "text": "white",
    "slope": 142,
    "rating": 76.3,
    "si_key": "si_ladies",
    "par_key": "par"
   },
   "White (L)": {
    "color": "#f0f0f0",
    "text": "black",
    "slope": 138,
    "rating": 74.0,
    "si_key": "si_ladies",
    "par_key": "par"
   },
   "Silver (L)": {
    "color": "#888888",
    "text": "white",
    "slope": 128,
    "rating": 70.1,
    "si_key": "si_ladies",
    "par_key": "par"
   }
  }
 },
 "Springbank Links": {
  "holes": 18,
  "par": [
   4,
   4,
   5,
   4,
   3,
   4,
   4,
   3,
   5,
   3,
   4,
   4,
   4,
   4,
   4,
   3,
   5,
   4
  ],
  "si_mens": [
   11,
   7,
   5,
   15,
   13,
   1,
   3,
   17,
   9,
   16,
   4,
   8,
   12,
   2,
   18,
   14,
   10,
   6
  ],
  "si_ladies": [
   11,
   5,
   7,
   15,
   13,
   1,
   3,
   17,
   9,
   14,
   6,
   10,
   12,
   2,
   18,
   16,
   8,
   4
  ],
  "tees": {
   "Emerald": {
    "color": "#2d5a27",
    "text": "white",
    "slope": 129,
    "rating": 71.6,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Blue": {
    "color": "#1a3a8a",
    "text": "white",
    "slope": 127,
    "rating": 69.8,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Blue/Silver": {
    "color": "#4a6fa5",
    "text": "white",
    "slope": 123,
    "rating": 67.8,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Silver": {
    "color": "#888888",
    "text": "white",
    "slope": 120,
    "rating": 66.2,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Silver/Gold Senior": {
    "color": "#b8a040",
    "text": "white",
    "slope": 115,
    "rating": 64.6,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Gold": {
    "color": "#c8a000",
    "text": "white",
    "slope": 119,
    "rating": 68.0,
    "si_key": "si_ladies",
    "par_key": "par"
   },
   "Red": {
    "color": "#c83020",
    "text": "white",
    "slope": 111,
    "rating": 65.1,
    "si_key": "si_ladies",
    "par_key": "par"
   }
  }
 },
 "Carstairs Community Golf Club": {
  "holes": 18,
  "par": [
   4,
   3,
   5,
   4,
   5,
   3,
   4,
   3,
   5,
   4,
   5,
   3,
   4,
   3,
   4,
   4,
   5,
   4
  ],
  "si_mens": [
   10,
   6,
   2,
   14,
   18,
   12,
   4,
   16,
   8,
   5,
   11,
   9,
   1,
   17,
   3,
   15,
   13,
   7
  ],
  "si_ladies": [
   8,
   18,
   6,
   12,
   2,
   16,
   14,
   10,
   4,
   7,
   3,
   15,
   11,
   17,
   5,
   13,
   1,
   9
  ],
  "tees": {
   "Black": {
    "color": "#222222",
    "text": "white",
    "slope": 131,
    "rating": 71.0,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Black/Blue": {
    "color": "#2a3a7a",
    "text": "white",
    "slope": 128,
    "rating": 70.1,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Blue": {
    "color": "#1a3a8a",
    "text": "white",
    "slope": 126,
    "rating": 69.7,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "Blue/White": {
    "color": "#4a6fa5",
    "text": "white",
    "slope": 117,
    "rating": 66.9,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "White": {
    "color": "#f0f0f0",
    "text": "black",
    "slope": 115,
    "rating": 66.1,
    "si_key": "si_mens",
    "par_key": "par"
   },
   "White (L)": {
    "color": "#f0f0f0",
    "text": "black",
    "slope": 133,
    "rating": 71.4,
    "si_key": "si_ladies",
    "par_key": "par"
   },
   "White/Green": {
    "color": "#b0c8b0",
    "text": "black",
    "slope": 128,
    "rating": 69.7,
    "si_key": "si_ladies",
    "par_key": "par"
   },
   "Green": {
    "color": "#2d7a2d",
    "text": "white",
    "slope": 125,
    "rating": 64.2,
    "si_key": "si_ladies",
    "par_key": "par"
   }
  }
 }
};
