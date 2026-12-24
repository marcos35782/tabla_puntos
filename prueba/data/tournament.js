// Archivo generado por scripts/build.js - NO editar a mano
window.TOURNAMENT_DATA = {
  "title": "CAMPEONATO DE VILLA ELITE - TEMPORADA 2",
  "season": "prueba",
  "pointsSystem": [
    15,
    12,
    10,
    8,
    7,
    6,
    5,
    4,
    3,
    2
  ],
  "totalRounds": null,
  "testSeason": true,
  "drivers": [
    {
      "id": "d_antsaws",
      "guids": [
        "76561198012125830"
      ],
      "name": "Antsaws",
      "team": "Nerv",
      "color": "#9333ea",
      "number": "27",
      "active": true,
      "licensePoints": 5,
      "adjustments": [],
      "carImage": "assets/cars/d_antsaws.webp"
    },
    {
      "id": "d_gaspar",
      "guids": [
        "76561198125014864"
      ],
      "name": "Gaspar",
      "team": "Mercado Libre",
      "color": "#facc15",
      "number": "9",
      "active": true,
      "licensePoints": 5,
      "adjustments": [],
      "carImage": "assets/cars/d_gaspar.webp"
    },
    {
      "id": "d_marke",
      "guids": [
        "76561198127327705"
      ],
      "name": "MarKE",
      "team": "El Mango",
      "color": "#d97706",
      "number": "35",
      "active": true,
      "licensePoints": 5,
      "adjustments": [],
      "carImage": "assets/cars/d_marke.webp"
    },
    {
      "id": "d_kiwi",
      "guids": [
        "76561198080462192"
      ],
      "name": "Kiwi",
      "team": "McLaren",
      "color": "#2563eb",
      "number": "25",
      "active": true,
      "licensePoints": 5,
      "adjustments": [],
      "carImage": "assets/cars/d_kiwi.webp"
    },
    {
      "id": "d_nauta",
      "guids": [
        "76561198170493259"
      ],
      "name": "Nauta",
      "team": "GPT",
      "color": "#dc2626",
      "number": "67",
      "active": true,
      "licensePoints": 5,
      "adjustments": [],
      "carImage": "assets/cars/d_nauta.webp"
    },
    {
      "id": "d_bagna",
      "guids": [
        "76561198837224223"
      ],
      "name": "Bagna",
      "team": "Mercedes",
      "color": "#6b7280",
      "number": "144",
      "active": true,
      "licensePoints": 5,
      "adjustments": [],
      "carImage": "assets/cars/d_bagna.webp"
    },
    {
      "id": "d_peluca",
      "guids": [
        "76561198126616939"
      ],
      "name": "Peluca",
      "team": "Privado",
      "color": "#10b981",
      "number": "03",
      "active": true,
      "licensePoints": 5,
      "adjustments": [],
      "carImage": "assets/cars/d_peluca.webp"
    },
    {
      "id": "d_julian_gimenez",
      "guids": [],
      "name": "Julian Gimenez",
      "acName": "Julian Gimenez",
      "team": "JM Motorsport",
      "color": "#b5a21e",
      "number": "84",
      "active": true,
      "licensePoints": 5,
      "adjustments": [],
      "selfRegistered": true,
      "registeredAt": "2026-12-21T22:03:15.450Z",
      "carImage": null
    }
  ],
  "races": [
    {
      "id": "r_prueba_01_ks_nurburgring_c1",
      "round": 1,
      "circuit": "GP de Nürburgring",
      "trackId": "ks_nurburgring",
      "folder": "nurburgring",
      "date": "2026-12-07",
      "raceLaps": 4,
      "sourceFile": "nurburgring/2026_12_7_3_58_RACE.json",
      "fastestLapDriverId": "d_antsaws",
      "fastestLapTime": 102921,
      "poleDriverId": "d_antsaws",
      "poleTime": 104134,
      "car": "ks_mazda_mx5_cup",
      "grid": {
        "d_antsaws": 1,
        "d_gaspar": 2,
        "d_kiwi": 3,
        "d_nauta": 4,
        "d_bagna": 5
      },
      "qualiTimes": {
        "d_antsaws": 104134,
        "d_gaspar": 104332,
        "d_kiwi": 106581,
        "d_nauta": 109965
      },
      "lapTimes": {
        "d_gaspar": [
          111221,
          104034,
          104490,
          104989
        ],
        "d_antsaws": [
          114457,
          106592,
          104884,
          102921
        ],
        "d_kiwi": [
          113384,
          107764,
          107241,
          108877
        ],
        "d_nauta": [
          116910,
          110438,
          108398,
          109577
        ],
        "d_bagna": [
          117220,
          112051,
          106930,
          110152
        ]
      },
      "lapCuts": {},
      "contacts": {
        "d_gaspar": {
          "car": 0,
          "wall": 0
        },
        "d_antsaws": {
          "car": 3,
          "wall": 0
        },
        "d_kiwi": {
          "car": 2,
          "wall": 0
        },
        "d_nauta": {
          "car": 1,
          "wall": 0
        },
        "d_bagna": {
          "car": 1,
          "wall": 0
        }
      },
      "incidentPoints": {
        "d_gaspar": 0,
        "d_antsaws": 3,
        "d_kiwi": 2,
        "d_nauta": 2,
        "d_bagna": 2
      },
      "incidents": [
        {
          "kind": "multi",
          "speed": 16,
          "contacts": 2,
          "walls": 0,
          "order": 1,
          "x": -47.7,
          "z": -123.4,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 437285,
          "drivers": [
            "d_antsaws",
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 24,
          "contacts": 1,
          "walls": 0,
          "order": 2,
          "x": 32,
          "z": 185.6,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 437285,
          "drivers": [
            "d_antsaws",
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 33,
          "contacts": 1,
          "walls": 0,
          "order": 3,
          "x": -61.2,
          "z": -109.9,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 446478,
          "drivers": [
            "d_bagna",
            "d_nauta"
          ]
        }
      ],
      "flBonus": true,
      "poleBonus": true,
      "results": [
        {
          "driverId": "d_gaspar",
          "position": 1,
          "dnf": false,
          "laps": 4,
          "bestLap": 104034,
          "totalTime": 424727
        },
        {
          "driverId": "d_antsaws",
          "position": 2,
          "dnf": false,
          "laps": 4,
          "bestLap": 102921,
          "totalTime": 428854
        },
        {
          "driverId": "d_kiwi",
          "position": 3,
          "dnf": false,
          "laps": 4,
          "bestLap": 107241,
          "totalTime": 437279
        },
        {
          "driverId": "d_nauta",
          "position": 4,
          "dnf": false,
          "laps": 4,
          "bestLap": 108398,
          "totalTime": 445348
        },
        {
          "driverId": "d_bagna",
          "position": 5,
          "dnf": false,
          "laps": 4,
          "bestLap": 106930,
          "totalTime": 446458
        }
      ],
      "finishBonus": true,
      "comebackBonus": true,
      "cleanBonus": true,
      "cleanMaxPoints": 3,
      "heat": 1
    },
    {
      "id": "r_prueba_01_ks_nurburgring_c2",
      "round": 1,
      "circuit": "GP de Nürburgring",
      "trackId": "ks_nurburgring",
      "folder": "nurburgring",
      "date": "2026-12-07",
      "raceLaps": 4,
      "sourceFile": "nurburgring/2026_12_7_4_6_RACE.json",
      "fastestLapDriverId": "d_antsaws",
      "fastestLapTime": 103912,
      "poleDriverId": "",
      "poleTime": null,
      "car": "ks_mazda_mx5_cup",
      "grid": {
        "d_bagna": 1,
        "d_nauta": 2,
        "d_kiwi": 3,
        "d_antsaws": 4,
        "d_gaspar": 5
      },
      "qualiTimes": null,
      "lapTimes": {
        "d_gaspar": [
          115088,
          104367,
          104823,
          104697
        ],
        "d_antsaws": [
          116735,
          103912,
          105089,
          103934
        ],
        "d_bagna": [
          113515,
          104865,
          107486,
          105388
        ],
        "d_kiwi": [
          114990,
          108279,
          107963,
          107003
        ],
        "d_nauta": [
          117803,
          107323,
          107884,
          106394
        ]
      },
      "lapCuts": {},
      "contacts": {
        "d_gaspar": {
          "car": 1,
          "wall": 1
        },
        "d_antsaws": {
          "car": 1,
          "wall": 0
        },
        "d_bagna": {
          "car": 2,
          "wall": 1
        },
        "d_kiwi": {
          "car": 2,
          "wall": 0
        },
        "d_nauta": {
          "car": 1,
          "wall": 0
        }
      },
      "incidentPoints": {
        "d_gaspar": 2,
        "d_antsaws": 1,
        "d_bagna": 4,
        "d_kiwi": 2,
        "d_nauta": 1
      },
      "incidents": [
        {
          "kind": "car",
          "speed": 13,
          "contacts": 1,
          "walls": 0,
          "order": 1,
          "x": -116.7,
          "z": 41.2,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 439415,
          "drivers": [
            "d_kiwi",
            "d_nauta"
          ]
        },
        {
          "kind": "car",
          "speed": 13,
          "contacts": 1,
          "walls": 0,
          "order": 2,
          "x": -13.3,
          "z": -690.8,
          "lap": 1,
          "lapTo": 2,
          "sure": false,
          "from": 0,
          "to": 223287,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "wall",
          "speed": 11,
          "contacts": 1,
          "walls": 1,
          "order": 3,
          "x": -16,
          "z": -665.5,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 428984,
          "drivers": [
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 15,
          "contacts": 1,
          "walls": 0,
          "order": 4,
          "x": -302,
          "z": -544.7,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 431280,
          "drivers": [
            "d_bagna",
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 4,
          "contacts": 1,
          "walls": 0,
          "order": 5,
          "x": -253.7,
          "z": -87.5,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 431280,
          "drivers": [
            "d_bagna",
            "d_antsaws"
          ]
        },
        {
          "kind": "wall",
          "speed": 53,
          "contacts": 1,
          "walls": 1,
          "order": 6,
          "x": -31.6,
          "z": -1000.5,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 431280,
          "drivers": [
            "d_bagna"
          ]
        }
      ],
      "flBonus": true,
      "poleBonus": false,
      "results": [
        {
          "driverId": "d_gaspar",
          "position": 1,
          "dnf": false,
          "laps": 4,
          "bestLap": 104367,
          "totalTime": 428972
        },
        {
          "driverId": "d_antsaws",
          "position": 2,
          "dnf": false,
          "laps": 4,
          "bestLap": 103912,
          "totalTime": 429668
        },
        {
          "driverId": "d_bagna",
          "position": 3,
          "dnf": false,
          "laps": 4,
          "bestLap": 104865,
          "totalTime": 431253
        },
        {
          "driverId": "d_kiwi",
          "position": 4,
          "dnf": false,
          "laps": 4,
          "bestLap": 107003,
          "totalTime": 438245
        },
        {
          "driverId": "d_nauta",
          "position": 5,
          "dnf": false,
          "laps": 4,
          "bestLap": 106394,
          "totalTime": 439410
        }
      ],
      "finishBonus": true,
      "comebackBonus": true,
      "cleanBonus": true,
      "cleanMaxPoints": 3,
      "heat": 2,
      "gridType": "reversed"
    },
    {
      "id": "r_prueba_02_ks_nurburgring_c1",
      "round": 2,
      "circuit": "GP de Nürburgring",
      "trackId": "ks_nurburgring",
      "folder": "nurburgring pretemporada",
      "date": "2026-12-12",
      "raceLaps": 7,
      "sourceFile": "nurburgring pretemporada/2026_12_12_23_59_RACE.json",
      "fastestLapDriverId": "d_gaspar",
      "fastestLapTime": 106985,
      "poleDriverId": "d_gaspar",
      "poleTime": 108248,
      "car": "ks_mazda_mx5_cup",
      "grid": {
        "d_gaspar": 1,
        "d_kiwi": 2,
        "d_antsaws": 3
      },
      "qualiTimes": {
        "d_gaspar": 108248,
        "d_kiwi": 110721
      },
      "lapTimes": {
        "d_gaspar": [
          115077,
          108585,
          109025,
          106985,
          115977,
          109341,
          108661
        ],
        "d_antsaws": [
          118899,
          113620,
          112254,
          115172,
          108398,
          111314,
          107053
        ],
        "d_kiwi": [
          120102
        ]
      },
      "lapCuts": {},
      "contacts": {
        "d_gaspar": {
          "car": 0,
          "wall": 0
        },
        "d_antsaws": {
          "car": 0,
          "wall": 1
        },
        "d_kiwi": {
          "car": 0,
          "wall": 0
        }
      },
      "incidentPoints": {
        "d_gaspar": 0,
        "d_antsaws": 1,
        "d_kiwi": 0
      },
      "incidents": [
        {
          "kind": "wall",
          "speed": 5,
          "contacts": 1,
          "walls": 1,
          "order": 1,
          "x": -65.2,
          "z": -159.2,
          "lap": 1,
          "lapTo": 7,
          "sure": false,
          "from": 0,
          "to": 786702,
          "drivers": [
            "d_antsaws"
          ]
        }
      ],
      "flBonus": true,
      "poleBonus": true,
      "results": [
        {
          "driverId": "d_gaspar",
          "position": 1,
          "dnf": false,
          "laps": 7,
          "bestLap": 106985,
          "totalTime": 773638
        },
        {
          "driverId": "d_antsaws",
          "position": 2,
          "dnf": false,
          "laps": 7,
          "bestLap": 107053,
          "totalTime": 786699
        },
        {
          "driverId": "d_kiwi",
          "position": 3,
          "dnf": true,
          "laps": 1,
          "bestLap": 120102,
          "totalTime": 120095
        }
      ],
      "finishBonus": true,
      "comebackBonus": true,
      "cleanBonus": true,
      "cleanMaxPoints": 3,
      "heat": 1
    },
    {
      "id": "r_prueba_02_ks_nurburgring_c2",
      "round": 2,
      "circuit": "GP de Nürburgring",
      "trackId": "ks_nurburgring",
      "folder": "nurburgring pretemporada",
      "date": "2026-12-13",
      "raceLaps": 7,
      "sourceFile": "nurburgring pretemporada/2026_12_13_0_15_RACE.json",
      "fastestLapDriverId": "d_antsaws",
      "fastestLapTime": 106481,
      "poleDriverId": "",
      "poleTime": null,
      "car": "ks_mazda_mx5_cup",
      "grid": {
        "d_kiwi": 1,
        "d_antsaws": 2,
        "d_gaspar": 3
      },
      "qualiTimes": null,
      "lapTimes": {
        "d_gaspar": [
          125313,
          107158,
          106493,
          108848,
          114329,
          109560,
          110780
        ],
        "d_kiwi": [
          118530,
          109421,
          109127,
          110991,
          110862,
          112000,
          116105
        ],
        "d_antsaws": [
          118805,
          109690,
          146147,
          114753,
          112347,
          107567,
          106481
        ]
      },
      "lapCuts": {},
      "contacts": {
        "d_gaspar": {
          "car": 11,
          "wall": 3
        },
        "d_kiwi": {
          "car": 13,
          "wall": 1
        },
        "d_antsaws": {
          "car": 2,
          "wall": 4
        }
      },
      "incidentPoints": {
        "d_gaspar": 29,
        "d_kiwi": 25,
        "d_antsaws": 9
      },
      "incidents": [
        {
          "kind": "car",
          "speed": 24,
          "contacts": 1,
          "walls": 0,
          "order": 1,
          "x": -12.7,
          "z": -198.4,
          "lap": 1,
          "lapTo": 3,
          "sure": false,
          "from": 0,
          "to": 374637,
          "drivers": [
            "d_kiwi",
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 20,
          "contacts": 1,
          "walls": 0,
          "order": 2,
          "x": 3,
          "z": 220.9,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 125325,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 23,
          "contacts": 1,
          "walls": 0,
          "order": 3,
          "x": -207.5,
          "z": -703.9,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 125325,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "wall",
          "speed": 7,
          "contacts": 1,
          "walls": 1,
          "order": 4,
          "x": -158,
          "z": -757.6,
          "lap": 1,
          "lapTo": 3,
          "sure": false,
          "from": 0,
          "to": 338973,
          "drivers": [
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 14,
          "contacts": 1,
          "walls": 0,
          "order": 5,
          "x": -1.8,
          "z": -316.4,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 227965,
          "to": 374637,
          "drivers": [
            "d_kiwi",
            "d_antsaws"
          ]
        },
        {
          "kind": "wall",
          "speed": 27,
          "contacts": 1,
          "walls": 1,
          "order": 6,
          "x": -123.9,
          "z": -61.2,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 228517,
          "to": 374637,
          "drivers": [
            "d_antsaws"
          ]
        },
        {
          "kind": "wall",
          "speed": 30,
          "contacts": 1,
          "walls": 1,
          "order": 7,
          "x": -366.2,
          "z": -90.4,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 228517,
          "to": 374637,
          "drivers": [
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 7,
          "contacts": 1,
          "walls": 0,
          "order": 8,
          "x": -330.2,
          "z": -504.5,
          "lap": 5,
          "lapTo": 5,
          "sure": true,
          "from": 447818,
          "to": 562158,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 9,
          "contacts": 1,
          "walls": 0,
          "order": 9,
          "x": -198.4,
          "z": -721.1,
          "lap": 5,
          "lapTo": 5,
          "sure": true,
          "from": 447818,
          "to": 562158,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 17,
          "contacts": 1,
          "walls": 0,
          "order": 10,
          "x": -73.7,
          "z": -1012.3,
          "lap": 5,
          "lapTo": 5,
          "sure": true,
          "from": 447818,
          "to": 562158,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 63,
          "contacts": 1,
          "walls": 0,
          "order": 11,
          "x": -15.6,
          "z": -179.2,
          "lap": 5,
          "lapTo": 5,
          "sure": true,
          "from": 447818,
          "to": 562158,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "walls",
          "speed": 49,
          "contacts": 2,
          "walls": 2,
          "order": 12,
          "x": -17.5,
          "z": -933.4,
          "lap": 5,
          "lapTo": 5,
          "sure": false,
          "from": 489403,
          "to": 601737,
          "drivers": [
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 30,
          "contacts": 1,
          "walls": 0,
          "order": 13,
          "x": -139.2,
          "z": -938.2,
          "lap": 5,
          "lapTo": 5,
          "sure": true,
          "from": 447818,
          "to": 562158,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 25,
          "contacts": 1,
          "walls": 0,
          "order": 14,
          "x": -217.7,
          "z": -254.7,
          "lap": 5,
          "lapTo": 5,
          "sure": true,
          "from": 447818,
          "to": 562158,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 68,
          "contacts": 1,
          "walls": 0,
          "order": 15,
          "x": -12.6,
          "z": -284.1,
          "lap": 5,
          "lapTo": 5,
          "sure": true,
          "from": 447818,
          "to": 562158,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "wall",
          "speed": 10,
          "contacts": 1,
          "walls": 1,
          "order": 16,
          "x": -23.9,
          "z": -229.1,
          "lap": 5,
          "lapTo": 5,
          "sure": false,
          "from": 448090,
          "to": 559009,
          "drivers": [
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 57,
          "contacts": 1,
          "walls": 1,
          "order": 17,
          "x": -21.7,
          "z": -269.8,
          "lap": 5,
          "lapTo": 5,
          "sure": true,
          "from": 447818,
          "to": 562158,
          "drivers": [
            "d_gaspar"
          ]
        },
        {
          "kind": "wall",
          "speed": 6,
          "contacts": 1,
          "walls": 1,
          "order": 18,
          "x": -25.6,
          "z": -218.4,
          "lap": 5,
          "lapTo": 5,
          "sure": true,
          "from": 447818,
          "to": 562158,
          "drivers": [
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 117,
          "contacts": 1,
          "walls": 0,
          "order": 19,
          "x": -42.7,
          "z": -106.6,
          "lap": 7,
          "lapTo": 7,
          "sure": true,
          "from": 670959,
          "to": 787067,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 36,
          "contacts": 1,
          "walls": 0,
          "order": 20,
          "x": -53,
          "z": -86,
          "lap": 7,
          "lapTo": 7,
          "sure": true,
          "from": 670959,
          "to": 787067,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        }
      ],
      "flBonus": true,
      "poleBonus": false,
      "results": [
        {
          "driverId": "d_gaspar",
          "position": 1,
          "dnf": false,
          "laps": 7,
          "bestLap": 106493,
          "totalTime": 782466
        },
        {
          "driverId": "d_kiwi",
          "position": 2,
          "dnf": false,
          "laps": 7,
          "bestLap": 109127,
          "totalTime": 787051
        },
        {
          "driverId": "d_antsaws",
          "position": 3,
          "dnf": false,
          "laps": 7,
          "bestLap": 106481,
          "totalTime": 815806
        }
      ],
      "finishBonus": true,
      "comebackBonus": true,
      "cleanBonus": true,
      "cleanMaxPoints": 3,
      "heat": 2,
      "gridType": "reversed"
    },
    {
      "id": "r_prueba_03_okayama_c1",
      "round": 3,
      "circuit": "GP de Okayama",
      "trackId": "okayama",
      "folder": "okayama pretemporada",
      "date": "2026-12-13",
      "raceLaps": 4,
      "sourceFile": "okayama pretemporada/2026_12_13_0_45_RACE.json",
      "fastestLapDriverId": "d_gaspar",
      "fastestLapTime": 110682,
      "poleDriverId": "d_antsaws",
      "poleTime": 111281,
      "car": "ks_mazda_mx5_cup",
      "grid": {
        "d_antsaws": 1,
        "d_gaspar": 2,
        "d_kiwi": 3
      },
      "qualiTimes": {
        "d_antsaws": 111281,
        "d_gaspar": 111659,
        "d_kiwi": 114022
      },
      "lapTimes": {
        "d_gaspar": [
          125241,
          110682,
          119457,
          111960
        ],
        "d_antsaws": [
          117240,
          117801,
          129959,
          118974
        ],
        "d_kiwi": [
          121525,
          113833,
          127544,
          128874
        ]
      },
      "lapCuts": {},
      "contacts": {
        "d_gaspar": {
          "car": 3,
          "wall": 1
        },
        "d_antsaws": {
          "car": 5,
          "wall": 4
        },
        "d_kiwi": {
          "car": 7,
          "wall": 3
        }
      },
      "incidentPoints": {
        "d_gaspar": 4,
        "d_antsaws": 15,
        "d_kiwi": 15
      },
      "incidents": [
        {
          "kind": "car",
          "speed": 8,
          "contacts": 1,
          "walls": 0,
          "order": 1,
          "x": -101.5,
          "z": 191.3,
          "lap": 1,
          "lapTo": 3,
          "sure": false,
          "from": 0,
          "to": 362922,
          "drivers": [
            "d_gaspar",
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 17,
          "contacts": 1,
          "walls": 1,
          "order": 2,
          "x": -98.9,
          "z": 129,
          "lap": 1,
          "lapTo": 3,
          "sure": false,
          "from": 0,
          "to": 355388,
          "drivers": [
            "d_gaspar"
          ]
        },
        {
          "kind": "wall",
          "speed": 38,
          "contacts": 1,
          "walls": 1,
          "order": 3,
          "x": -44.2,
          "z": -69.3,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 235043,
          "to": 364998,
          "drivers": [
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 45,
          "contacts": 1,
          "walls": 0,
          "order": 4,
          "x": -50.9,
          "z": 213.7,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 235043,
          "to": 364998,
          "drivers": [
            "d_antsaws",
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 20,
          "contacts": 1,
          "walls": 0,
          "order": 5,
          "x": -81.4,
          "z": 84.9,
          "lap": 3,
          "lapTo": 3,
          "sure": false,
          "from": 235375,
          "to": 362922,
          "drivers": [
            "d_gaspar",
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 40,
          "contacts": 1,
          "walls": 1,
          "order": 6,
          "x": -47.4,
          "z": 50.2,
          "lap": 3,
          "lapTo": 3,
          "sure": false,
          "from": 235375,
          "to": 362922,
          "drivers": [
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 18,
          "contacts": 1,
          "walls": 0,
          "order": 7,
          "x": -213,
          "z": -161.4,
          "lap": 3,
          "lapTo": 3,
          "sure": false,
          "from": 235375,
          "to": 362922,
          "drivers": [
            "d_gaspar",
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 72,
          "contacts": 1,
          "walls": 1,
          "order": 8,
          "x": -287.8,
          "z": -172.7,
          "lap": 3,
          "lapTo": 3,
          "sure": false,
          "from": 235375,
          "to": 362922,
          "drivers": [
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 54,
          "contacts": 1,
          "walls": 1,
          "order": 9,
          "x": -341.5,
          "z": -135.9,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 235043,
          "to": 364998,
          "drivers": [
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 23,
          "contacts": 1,
          "walls": 0,
          "order": 10,
          "x": -9.4,
          "z": -160.2,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 235043,
          "to": 364998,
          "drivers": [
            "d_antsaws",
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 94,
          "contacts": 1,
          "walls": 1,
          "order": 11,
          "x": 13.3,
          "z": -142.3,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 235043,
          "to": 364998,
          "drivers": [
            "d_antsaws"
          ]
        },
        {
          "kind": "wall",
          "speed": 12,
          "contacts": 1,
          "walls": 1,
          "order": 12,
          "x": 46.5,
          "z": -133.5,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 235043,
          "to": 364998,
          "drivers": [
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 6,
          "contacts": 1,
          "walls": 0,
          "order": 13,
          "x": -426,
          "z": -296.2,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 235043,
          "to": 364998,
          "drivers": [
            "d_antsaws",
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 13,
          "contacts": 1,
          "walls": 0,
          "order": 14,
          "x": -262.3,
          "z": -245.6,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 235043,
          "to": 364998,
          "drivers": [
            "d_antsaws",
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 17,
          "contacts": 1,
          "walls": 0,
          "order": 15,
          "x": -213.9,
          "z": -227.9,
          "lap": 3,
          "lapTo": 3,
          "sure": true,
          "from": 235043,
          "to": 364998,
          "drivers": [
            "d_antsaws",
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 3,
          "contacts": 1,
          "walls": 1,
          "order": 16,
          "x": -163,
          "z": -198.9,
          "lap": 3,
          "lapTo": 4,
          "sure": false,
          "from": 235375,
          "to": 491839,
          "drivers": [
            "d_kiwi"
          ]
        }
      ],
      "flBonus": true,
      "poleBonus": true,
      "results": [
        {
          "driverId": "d_gaspar",
          "position": 1,
          "dnf": false,
          "laps": 4,
          "bestLap": 110682,
          "totalTime": 467335
        },
        {
          "driverId": "d_antsaws",
          "position": 2,
          "dnf": false,
          "laps": 4,
          "bestLap": 117240,
          "totalTime": 483978
        },
        {
          "driverId": "d_kiwi",
          "position": 3,
          "dnf": false,
          "laps": 4,
          "bestLap": 113833,
          "totalTime": 491827
        }
      ],
      "finishBonus": true,
      "comebackBonus": true,
      "cleanBonus": true,
      "cleanMaxPoints": 3,
      "heat": 1
    },
    {
      "id": "r_prueba_03_okayama_c2",
      "round": 3,
      "circuit": "GP de Okayama",
      "trackId": "okayama",
      "folder": "okayama pretemporada",
      "date": "2026-12-13",
      "raceLaps": 4,
      "sourceFile": "okayama pretemporada/2026_12_13_0_54_RACE.json",
      "fastestLapDriverId": "d_gaspar",
      "fastestLapTime": 110888,
      "poleDriverId": "",
      "poleTime": null,
      "car": "ks_mazda_mx5_cup",
      "grid": {
        "d_kiwi": 1,
        "d_antsaws": 2,
        "d_gaspar": 3
      },
      "qualiTimes": null,
      "lapTimes": {
        "d_gaspar": [
          122778,
          110888,
          112907,
          112777
        ],
        "d_kiwi": [
          124465,
          119206,
          118220,
          115185
        ],
        "d_antsaws": [
          125367,
          115965,
          120167,
          127821
        ]
      },
      "lapCuts": {},
      "contacts": {
        "d_gaspar": {
          "car": 3,
          "wall": 1
        },
        "d_kiwi": {
          "car": 7,
          "wall": 0
        },
        "d_antsaws": {
          "car": 3,
          "wall": 0
        }
      },
      "incidentPoints": {
        "d_gaspar": 8,
        "d_kiwi": 11,
        "d_antsaws": 3
      },
      "incidents": [
        {
          "kind": "car",
          "speed": 6,
          "contacts": 1,
          "walls": 0,
          "order": 1,
          "x": -88.8,
          "z": 204.3,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 489313,
          "drivers": [
            "d_antsaws",
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 11,
          "contacts": 1,
          "walls": 0,
          "order": 2,
          "x": 348.7,
          "z": 15.2,
          "lap": 1,
          "lapTo": 2,
          "sure": false,
          "from": 0,
          "to": 243680,
          "drivers": [
            "d_gaspar",
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 11,
          "contacts": 1,
          "walls": 0,
          "order": 3,
          "x": 297.5,
          "z": -34,
          "lap": 1,
          "lapTo": 2,
          "sure": false,
          "from": 0,
          "to": 243680,
          "drivers": [
            "d_gaspar",
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 11,
          "contacts": 1,
          "walls": 0,
          "order": 4,
          "x": 529.1,
          "z": 160.6,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 489313,
          "drivers": [
            "d_kiwi",
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 23,
          "contacts": 1,
          "walls": 0,
          "order": 5,
          "x": -60.4,
          "z": 214.7,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 489313,
          "drivers": [
            "d_antsaws",
            "d_kiwi"
          ]
        },
        {
          "kind": "multi",
          "speed": 167,
          "contacts": 3,
          "walls": 1,
          "order": 6,
          "x": 13.6,
          "z": 215.6,
          "lap": 1,
          "lapTo": 2,
          "sure": false,
          "from": 0,
          "to": 243680,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        }
      ],
      "flBonus": true,
      "poleBonus": false,
      "results": [
        {
          "driverId": "d_gaspar",
          "position": 1,
          "dnf": false,
          "laps": 4,
          "bestLap": 110888,
          "totalTime": 459334
        },
        {
          "driverId": "d_kiwi",
          "position": 2,
          "dnf": false,
          "laps": 4,
          "bestLap": 115185,
          "totalTime": 477086
        },
        {
          "driverId": "d_antsaws",
          "position": 3,
          "dnf": false,
          "laps": 4,
          "bestLap": 115965,
          "totalTime": 489323
        }
      ],
      "finishBonus": true,
      "comebackBonus": true,
      "cleanBonus": true,
      "cleanMaxPoints": 3,
      "heat": 2,
      "gridType": "reversed"
    },
    {
      "id": "r_prueba_04_okayama_c1",
      "round": 4,
      "circuit": "GP de Okayama",
      "trackId": "okayama",
      "folder": "okayama gr86",
      "date": "2026-12-15",
      "raceLaps": 6,
      "sourceFile": "okayama gr86/2026_12_15_23_54_RACE.json",
      "fastestLapDriverId": "d_gaspar",
      "fastestLapTime": 108517,
      "poleDriverId": "d_gaspar",
      "poleTime": 108167,
      "car": "toyota_gr86_2022",
      "grid": {
        "d_gaspar": 1,
        "d_antsaws": 2,
        "d_kiwi": 3,
        "d_peluca": 4,
        "d_bagna": 5
      },
      "qualiTimes": {
        "d_gaspar": 108167,
        "d_antsaws": 109285,
        "d_kiwi": 110665,
        "d_peluca": 112801,
        "d_bagna": 375615
      },
      "lapTimes": {
        "d_bagna": [
          116831,
          108556,
          108901,
          109850,
          110064,
          108737
        ],
        "d_gaspar": [
          120264,
          109268,
          109100,
          109154,
          108525,
          108517
        ],
        "d_antsaws": [
          115655,
          108686,
          112305,
          109241,
          114357,
          109233
        ],
        "d_peluca": [
          118823,
          114375,
          114372,
          111473,
          110734,
          110782
        ],
        "d_kiwi": [
          121411,
          112290,
          112761,
          124775,
          467413
        ]
      },
      "lapCuts": {},
      "contacts": {
        "d_bagna": {
          "car": 2,
          "wall": 0
        },
        "d_gaspar": {
          "car": 4,
          "wall": 0
        },
        "d_antsaws": {
          "car": 1,
          "wall": 1
        },
        "d_peluca": {
          "car": 1,
          "wall": 0
        },
        "d_kiwi": {
          "car": 2,
          "wall": 1
        }
      },
      "incidentPoints": {
        "d_bagna": 5,
        "d_gaspar": 8,
        "d_antsaws": 3,
        "d_peluca": 2,
        "d_kiwi": 5
      },
      "incidents": [
        {
          "kind": "car",
          "speed": 13,
          "contacts": 1,
          "walls": 0,
          "order": 1,
          "x": -78.4,
          "z": 207.5,
          "lap": 1,
          "lapTo": 5,
          "sure": false,
          "from": 0,
          "to": 560240,
          "drivers": [
            "d_gaspar",
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 54,
          "contacts": 1,
          "walls": 0,
          "order": 2,
          "x": -547.1,
          "z": -189.6,
          "lap": 1,
          "lapTo": 2,
          "sure": false,
          "from": 0,
          "to": 233731,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 27,
          "contacts": 1,
          "walls": 0,
          "order": 3,
          "x": -590,
          "z": -220.1,
          "lap": 1,
          "lapTo": 4,
          "sure": false,
          "from": 0,
          "to": 471271,
          "drivers": [
            "d_peluca",
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 34,
          "contacts": 1,
          "walls": 1,
          "order": 4,
          "x": 345.5,
          "z": -66.5,
          "lap": 5,
          "lapTo": 5,
          "sure": true,
          "from": 471271,
          "to": 938699,
          "drivers": [
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 50,
          "contacts": 1,
          "walls": 1,
          "order": 5,
          "x": 154.6,
          "z": 81.1,
          "lap": 5,
          "lapTo": 6,
          "sure": false,
          "from": 445882,
          "to": 669473,
          "drivers": [
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 13,
          "contacts": 1,
          "walls": 0,
          "order": 6,
          "x": 89,
          "z": -69.3,
          "lap": 6,
          "lapTo": 6,
          "sure": false,
          "from": 554236,
          "to": 664832,
          "drivers": [
            "d_bagna",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 75,
          "contacts": 1,
          "walls": 0,
          "order": 7,
          "x": 450.4,
          "z": 157.1,
          "lap": 6,
          "lapTo": 6,
          "sure": false,
          "from": 554236,
          "to": 664832,
          "drivers": [
            "d_bagna",
            "d_gaspar"
          ]
        }
      ],
      "flBonus": true,
      "poleBonus": true,
      "results": [
        {
          "driverId": "d_bagna",
          "position": 1,
          "dnf": false,
          "laps": 6,
          "bestLap": 108556,
          "totalTime": 662939
        },
        {
          "driverId": "d_gaspar",
          "position": 2,
          "dnf": false,
          "laps": 6,
          "bestLap": 108517,
          "totalTime": 664813
        },
        {
          "driverId": "d_antsaws",
          "position": 3,
          "dnf": false,
          "laps": 6,
          "bestLap": 108686,
          "totalTime": 669469
        },
        {
          "driverId": "d_peluca",
          "position": 4,
          "dnf": false,
          "laps": 6,
          "bestLap": 110734,
          "totalTime": 680558
        },
        {
          "driverId": "d_kiwi",
          "position": 5,
          "dnf": false,
          "laps": 5,
          "bestLap": 112290,
          "totalTime": 938678
        }
      ],
      "finishBonus": true,
      "comebackBonus": true,
      "cleanBonus": true,
      "cleanMaxPoints": 3,
      "heat": 1
    },
    {
      "id": "r_prueba_04_okayama_c2",
      "round": 4,
      "circuit": "GP de Okayama",
      "trackId": "okayama",
      "folder": "okayama gr86",
      "date": "2026-12-16",
      "raceLaps": 6,
      "sourceFile": "okayama gr86/2026_12_16_0_8_RACE.json",
      "fastestLapDriverId": "d_antsaws",
      "fastestLapTime": 116764,
      "poleDriverId": "",
      "poleTime": null,
      "car": "toyota_gr86_2022",
      "grid": {
        "d_kiwi": 1,
        "d_peluca": 2,
        "d_antsaws": 3,
        "d_gaspar": 4,
        "d_bagna": 5,
        "d_nauta": 6
      },
      "qualiTimes": null,
      "lapTimes": {
        "d_gaspar": [
          128076,
          118318,
          117320,
          117452,
          121061,
          116822
        ],
        "d_bagna": [
          127156,
          120682,
          116902,
          120219,
          118300,
          118085
        ],
        "d_antsaws": [
          132581,
          117898,
          117410,
          116764,
          118887,
          119025
        ],
        "d_kiwi": [
          129704,
          119775,
          120698,
          118231,
          119080,
          117289
        ],
        "d_peluca": [
          132128,
          127028,
          123424,
          119359,
          122739,
          120428
        ],
        "d_nauta": [
          147094,
          122113,
          121811,
          122241,
          120347,
          121925
        ]
      },
      "lapCuts": {},
      "contacts": {
        "d_gaspar": {
          "car": 1,
          "wall": 0
        },
        "d_bagna": {
          "car": 4,
          "wall": 0
        },
        "d_antsaws": {
          "car": 3,
          "wall": 0
        },
        "d_kiwi": {
          "car": 3,
          "wall": 0
        },
        "d_peluca": {
          "car": 2,
          "wall": 1
        },
        "d_nauta": {
          "car": 2,
          "wall": 0
        }
      },
      "incidentPoints": {
        "d_gaspar": 1,
        "d_bagna": 4,
        "d_antsaws": 3,
        "d_kiwi": 7,
        "d_peluca": 3,
        "d_nauta": 5
      },
      "incidents": [
        {
          "kind": "multi",
          "speed": 65,
          "contacts": 3,
          "walls": 0,
          "order": 1,
          "x": -76.2,
          "z": 212.2,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 147113,
          "drivers": [
            "d_kiwi",
            "d_nauta",
            "d_antsaws",
            "d_bagna"
          ]
        },
        {
          "kind": "car",
          "speed": 11,
          "contacts": 1,
          "walls": 0,
          "order": 2,
          "x": -484.4,
          "z": -183.7,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 147113,
          "drivers": [
            "d_kiwi",
            "d_nauta"
          ]
        },
        {
          "kind": "car",
          "speed": 8,
          "contacts": 1,
          "walls": 0,
          "order": 3,
          "x": 133.4,
          "z": -124.1,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 132142,
          "drivers": [
            "d_peluca",
            "d_bagna"
          ]
        },
        {
          "kind": "car",
          "speed": 20,
          "contacts": 1,
          "walls": 0,
          "order": 4,
          "x": 71.7,
          "z": -57.2,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 132142,
          "drivers": [
            "d_peluca",
            "d_gaspar"
          ]
        },
        {
          "kind": "wall",
          "speed": 10,
          "contacts": 1,
          "walls": 1,
          "order": 5,
          "x": 75.1,
          "z": -11.5,
          "lap": 1,
          "lapTo": 6,
          "sure": false,
          "from": 0,
          "to": 745122,
          "drivers": [
            "d_peluca"
          ]
        },
        {
          "kind": "car",
          "speed": 14,
          "contacts": 1,
          "walls": 0,
          "order": 6,
          "x": -45.3,
          "z": 212.4,
          "lap": 1,
          "lapTo": 6,
          "sure": false,
          "from": 0,
          "to": 722559,
          "drivers": [
            "d_bagna",
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 17,
          "contacts": 1,
          "walls": 0,
          "order": 7,
          "x": -111.5,
          "z": 191,
          "lap": 1,
          "lapTo": 6,
          "sure": false,
          "from": 0,
          "to": 722559,
          "drivers": [
            "d_bagna",
            "d_antsaws"
          ]
        }
      ],
      "flBonus": true,
      "poleBonus": false,
      "results": [
        {
          "driverId": "d_gaspar",
          "position": 1,
          "dnf": false,
          "laps": 6,
          "bestLap": 116822,
          "totalTime": 719036
        },
        {
          "driverId": "d_bagna",
          "position": 2,
          "dnf": false,
          "laps": 6,
          "bestLap": 116902,
          "totalTime": 721341
        },
        {
          "driverId": "d_antsaws",
          "position": 3,
          "dnf": false,
          "laps": 6,
          "bestLap": 116764,
          "totalTime": 722558
        },
        {
          "driverId": "d_kiwi",
          "position": 4,
          "dnf": false,
          "laps": 6,
          "bestLap": 117289,
          "totalTime": 724793
        },
        {
          "driverId": "d_peluca",
          "position": 5,
          "dnf": false,
          "laps": 6,
          "bestLap": 119359,
          "totalTime": 745102
        },
        {
          "driverId": "d_nauta",
          "position": 6,
          "dnf": false,
          "laps": 6,
          "bestLap": 120347,
          "totalTime": 755550
        }
      ],
      "finishBonus": true,
      "comebackBonus": true,
      "cleanBonus": true,
      "cleanMaxPoints": 3,
      "heat": 2,
      "gridType": "reversed"
    },
    {
      "id": "r_prueba_05_summit_point_main_c1",
      "round": 5,
      "circuit": "GP de Summit Point",
      "trackId": "summit_point_main",
      "folder": "summit point gr86",
      "date": "2026-12-16",
      "raceLaps": 5,
      "sourceFile": "summit point gr86/2026_12_16_0_44_RACE.json",
      "fastestLapDriverId": "d_antsaws",
      "fastestLapTime": 82460,
      "poleDriverId": "d_gaspar",
      "poleTime": 83550,
      "car": "toyota_gr86_2022",
      "grid": {
        "d_gaspar": 1,
        "d_antsaws": 2,
        "d_peluca": 3,
        "d_kiwi": 4,
        "d_nauta": 5
      },
      "qualiTimes": {
        "d_gaspar": 83550,
        "d_antsaws": 83588,
        "d_peluca": 86261,
        "d_kiwi": 87123,
        "d_nauta": 87594
      },
      "lapTimes": {
        "d_gaspar": [
          98988,
          87228,
          109404,
          88874,
          84054
        ],
        "d_antsaws": [
          159450,
          84545,
          82460,
          82992,
          83839
        ],
        "d_kiwi": [
          144586,
          89632,
          87976,
          87166,
          85740
        ],
        "d_peluca": [
          125901,
          94473,
          88208,
          88612,
          98502
        ],
        "d_nauta": [
          97405,
          88912,
          109149,
          88713,
          174420
        ]
      },
      "lapCuts": {},
      "contacts": {
        "d_gaspar": {
          "car": 7,
          "wall": 1
        },
        "d_antsaws": {
          "car": 2,
          "wall": 1
        },
        "d_kiwi": {
          "car": 3,
          "wall": 5
        },
        "d_peluca": {
          "car": 4,
          "wall": 4
        },
        "d_nauta": {
          "car": 8,
          "wall": 1
        }
      },
      "incidentPoints": {
        "d_gaspar": 13,
        "d_antsaws": 10,
        "d_kiwi": 23,
        "d_peluca": 27,
        "d_nauta": 11
      },
      "incidents": [
        {
          "kind": "car",
          "speed": 73,
          "contacts": 1,
          "walls": 0,
          "order": 1,
          "x": 374.5,
          "z": 662.5,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 159450,
          "drivers": [
            "d_kiwi",
            "d_antsaws"
          ]
        },
        {
          "kind": "multi",
          "speed": 63,
          "contacts": 2,
          "walls": 1,
          "order": 2,
          "x": 317.1,
          "z": 703.7,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 159450,
          "drivers": [
            "d_antsaws",
            "d_peluca"
          ]
        },
        {
          "kind": "car",
          "speed": 70,
          "contacts": 1,
          "walls": 0,
          "order": 3,
          "x": 354.1,
          "z": 674.4,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 125921,
          "drivers": [
            "d_peluca",
            "d_gaspar"
          ]
        },
        {
          "kind": "wall",
          "speed": 97,
          "contacts": 1,
          "walls": 1,
          "order": 4,
          "x": 316,
          "z": 708.1,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 125921,
          "drivers": [
            "d_peluca"
          ]
        },
        {
          "kind": "wall",
          "speed": 46,
          "contacts": 1,
          "walls": 1,
          "order": 5,
          "x": 295.1,
          "z": 692.6,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 98998,
          "drivers": [
            "d_gaspar"
          ]
        },
        {
          "kind": "wall",
          "speed": 66,
          "contacts": 1,
          "walls": 1,
          "order": 6,
          "x": 320.6,
          "z": 711.2,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 144607,
          "drivers": [
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 6,
          "contacts": 1,
          "walls": 0,
          "order": 7,
          "x": 236.9,
          "z": -44.2,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 98998,
          "drivers": [
            "d_nauta",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 22,
          "contacts": 1,
          "walls": 0,
          "order": 8,
          "x": 372.7,
          "z": -465.9,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 98998,
          "drivers": [
            "d_nauta",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 6,
          "contacts": 1,
          "walls": 0,
          "order": 9,
          "x": 422.4,
          "z": 556.2,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 98998,
          "drivers": [
            "d_nauta",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 23,
          "contacts": 1,
          "walls": 0,
          "order": 10,
          "x": 365.4,
          "z": 672.6,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 98998,
          "drivers": [
            "d_nauta",
            "d_gaspar"
          ]
        },
        {
          "kind": "multi",
          "speed": 48,
          "contacts": 2,
          "walls": 1,
          "order": 11,
          "x": 320.1,
          "z": 710.9,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 98998,
          "drivers": [
            "d_nauta",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 14,
          "contacts": 1,
          "walls": 0,
          "order": 12,
          "x": 303.9,
          "z": 675.6,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 98998,
          "drivers": [
            "d_nauta",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 36,
          "contacts": 1,
          "walls": 0,
          "order": 13,
          "x": 585.5,
          "z": 111.5,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 98998,
          "drivers": [
            "d_nauta",
            "d_gaspar"
          ]
        },
        {
          "kind": "car",
          "speed": 14,
          "contacts": 1,
          "walls": 0,
          "order": 14,
          "x": 697.8,
          "z": -254.9,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 98998,
          "drivers": [
            "d_nauta",
            "d_gaspar"
          ]
        },
        {
          "kind": "wall",
          "speed": 30,
          "contacts": 1,
          "walls": 1,
          "order": 15,
          "x": 297.7,
          "z": 694.5,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 125921,
          "drivers": [
            "d_peluca"
          ]
        },
        {
          "kind": "car",
          "speed": 88,
          "contacts": 1,
          "walls": 0,
          "order": 16,
          "x": 388.3,
          "z": 642.2,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 144607,
          "drivers": [
            "d_peluca",
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 64,
          "contacts": 1,
          "walls": 1,
          "order": 17,
          "x": 373.6,
          "z": 737.2,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 144607,
          "drivers": [
            "d_kiwi"
          ]
        },
        {
          "kind": "wall",
          "speed": 96,
          "contacts": 1,
          "walls": 1,
          "order": 18,
          "x": 358.7,
          "z": 732.8,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 125921,
          "drivers": [
            "d_peluca"
          ]
        },
        {
          "kind": "wall",
          "speed": 10,
          "contacts": 1,
          "walls": 1,
          "order": 19,
          "x": 382,
          "z": 738.6,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 144607,
          "drivers": [
            "d_kiwi"
          ]
        },
        {
          "kind": "car",
          "speed": 211,
          "contacts": 1,
          "walls": 0,
          "order": 20,
          "x": 367.4,
          "z": 667.8,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 144607,
          "drivers": [
            "d_kiwi",
            "d_peluca"
          ]
        },
        {
          "kind": "wall",
          "speed": 16,
          "contacts": 1,
          "walls": 1,
          "order": 21,
          "x": 356,
          "z": 731.8,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 125921,
          "drivers": [
            "d_peluca"
          ]
        },
        {
          "kind": "walls",
          "speed": 20,
          "contacts": 2,
          "walls": 2,
          "order": 22,
          "x": 341.3,
          "z": 724.4,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 144607,
          "drivers": [
            "d_kiwi"
          ]
        }
      ],
      "flBonus": true,
      "poleBonus": true,
      "results": [
        {
          "driverId": "d_gaspar",
          "position": 1,
          "dnf": false,
          "laps": 5,
          "bestLap": 84054,
          "totalTime": 468539
        },
        {
          "driverId": "d_antsaws",
          "position": 2,
          "dnf": false,
          "laps": 5,
          "bestLap": 82460,
          "totalTime": 493280
        },
        {
          "driverId": "d_kiwi",
          "position": 3,
          "dnf": false,
          "laps": 5,
          "bestLap": 85740,
          "totalTime": 495113
        },
        {
          "driverId": "d_peluca",
          "position": 4,
          "dnf": false,
          "laps": 5,
          "bestLap": 88208,
          "totalTime": 495741
        },
        {
          "driverId": "d_nauta",
          "position": 5,
          "dnf": false,
          "laps": 5,
          "bestLap": 88713,
          "totalTime": 558608
        }
      ],
      "finishBonus": true,
      "comebackBonus": true,
      "cleanBonus": true,
      "cleanMaxPoints": 3,
      "heat": 1
    },
    {
      "id": "r_prueba_05_summit_point_main_c2",
      "round": 5,
      "circuit": "GP de Summit Point",
      "trackId": "summit_point_main",
      "folder": "summit point gr86",
      "date": "2026-12-16",
      "raceLaps": 5,
      "sourceFile": "summit point gr86/2026_12_16_0_55_RACE.json",
      "fastestLapDriverId": "d_kiwi",
      "fastestLapTime": 92096,
      "poleDriverId": "",
      "poleTime": null,
      "car": "toyota_gr86_2022",
      "grid": {
        "d_nauta": 1,
        "d_peluca": 2,
        "d_kiwi": 3,
        "d_antsaws": 4,
        "d_gaspar": 5
      },
      "qualiTimes": null,
      "lapTimes": {
        "d_antsaws": [
          113300,
          99822,
          94274,
          94916,
          94071
        ],
        "d_peluca": [
          109399,
          96549,
          97514,
          98697,
          98765
        ],
        "d_gaspar": [
          123768,
          97316,
          95191,
          98673,
          106920
        ],
        "d_nauta": [
          113261,
          330717,
          98729
        ],
        "d_kiwi": [
          137814,
          92096,
          355417
        ]
      },
      "lapCuts": {},
      "contacts": {
        "d_antsaws": {
          "car": 2,
          "wall": 3
        },
        "d_peluca": {
          "car": 3,
          "wall": 1
        },
        "d_gaspar": {
          "car": 1,
          "wall": 0
        },
        "d_nauta": {
          "car": 3,
          "wall": 2
        },
        "d_kiwi": {
          "car": 2,
          "wall": 0
        }
      },
      "incidentPoints": {
        "d_antsaws": 10,
        "d_peluca": 6,
        "d_gaspar": 4,
        "d_nauta": 9,
        "d_kiwi": 6
      },
      "incidents": [
        {
          "kind": "car",
          "speed": 9,
          "contacts": 1,
          "walls": 0,
          "order": 1,
          "x": 357.9,
          "z": 675.5,
          "lap": 1,
          "lapTo": 1,
          "sure": true,
          "from": 0,
          "to": 113300,
          "drivers": [
            "d_antsaws",
            "d_peluca"
          ]
        },
        {
          "kind": "car",
          "speed": 20,
          "contacts": 1,
          "walls": 0,
          "order": 2,
          "x": 310.5,
          "z": 653.4,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 113269,
          "drivers": [
            "d_nauta",
            "d_peluca"
          ]
        },
        {
          "kind": "car",
          "speed": 8,
          "contacts": 1,
          "walls": 0,
          "order": 3,
          "x": 337,
          "z": 674.7,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 113300,
          "drivers": [
            "d_antsaws",
            "d_peluca"
          ]
        },
        {
          "kind": "car",
          "speed": 21,
          "contacts": 1,
          "walls": 0,
          "order": 4,
          "x": 370.6,
          "z": 127.5,
          "lap": 1,
          "lapTo": 1,
          "sure": false,
          "from": 0,
          "to": 113269,
          "drivers": [
            "d_nauta",
            "d_peluca"
          ]
        },
        {
          "kind": "wall",
          "speed": 15,
          "contacts": 1,
          "walls": 1,
          "order": 5,
          "x": 472,
          "z": 469.5,
          "lap": 2,
          "lapTo": 2,
          "sure": true,
          "from": 113269,
          "to": 444000,
          "drivers": [
            "d_nauta"
          ]
        },
        {
          "kind": "walls",
          "speed": 76,
          "contacts": 2,
          "walls": 2,
          "order": 6,
          "x": 175.5,
          "z": -268.2,
          "lap": 2,
          "lapTo": 2,
          "sure": true,
          "from": 113300,
          "to": 213120,
          "drivers": [
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 43,
          "contacts": 1,
          "walls": 0,
          "order": 7,
          "x": 66.4,
          "z": -386,
          "lap": 2,
          "lapTo": 2,
          "sure": false,
          "from": 113269,
          "to": 444000,
          "drivers": [
            "d_kiwi",
            "d_nauta"
          ]
        },
        {
          "kind": "wall",
          "speed": 55,
          "contacts": 1,
          "walls": 1,
          "order": 8,
          "x": 672.8,
          "z": -160,
          "lap": 2,
          "lapTo": 2,
          "sure": true,
          "from": 113300,
          "to": 213120,
          "drivers": [
            "d_antsaws"
          ]
        },
        {
          "kind": "car",
          "speed": 68,
          "contacts": 1,
          "walls": 0,
          "order": 9,
          "x": 151.1,
          "z": -317.1,
          "lap": 2,
          "lapTo": 2,
          "sure": false,
          "from": 123782,
          "to": 229929,
          "drivers": [
            "d_kiwi",
            "d_gaspar"
          ]
        },
        {
          "kind": "wall",
          "speed": 48,
          "contacts": 1,
          "walls": 1,
          "order": 10,
          "x": 308.8,
          "z": 702.7,
          "lap": 2,
          "lapTo": 2,
          "sure": false,
          "from": 109417,
          "to": 205966,
          "drivers": [
            "d_peluca"
          ]
        },
        {
          "kind": "wall",
          "speed": 93,
          "contacts": 1,
          "walls": 1,
          "order": 11,
          "x": 340.8,
          "z": 724.1,
          "lap": 2,
          "lapTo": 2,
          "sure": true,
          "from": 113269,
          "to": 444000,
          "drivers": [
            "d_nauta"
          ]
        }
      ],
      "flBonus": true,
      "poleBonus": false,
      "results": [
        {
          "driverId": "d_antsaws",
          "position": 1,
          "dnf": false,
          "laps": 5,
          "bestLap": 94071,
          "totalTime": 496376
        },
        {
          "driverId": "d_peluca",
          "position": 2,
          "dnf": false,
          "laps": 5,
          "bestLap": 96549,
          "totalTime": 500921
        },
        {
          "driverId": "d_gaspar",
          "position": 3,
          "dnf": false,
          "laps": 5,
          "bestLap": 95191,
          "totalTime": 521861
        },
        {
          "driverId": "d_nauta",
          "position": 4,
          "dnf": false,
          "laps": 3,
          "bestLap": 98729,
          "totalTime": 542716
        },
        {
          "driverId": "d_kiwi",
          "position": 5,
          "dnf": false,
          "laps": 3,
          "bestLap": 92096,
          "totalTime": 585339
        }
      ],
      "finishBonus": true,
      "comebackBonus": true,
      "cleanBonus": true,
      "cleanMaxPoints": 3,
      "heat": 2,
      "gridType": "reversed"
    }
  ],
  "pendingRounds": [],
  "warnings": [],
  "pastSeasons": [
    {
      "title": "CAMPEONATO DE VILLA ELITE - TEMPORADA 2026",
      "pointsSystem": [
        25,
        18,
        15,
        12,
        10,
        8,
        6,
        4,
        2,
        1
      ],
      "standings": [
        {
          "id": "d_antsaws",
          "name": "Antsaws",
          "team": "Nerv",
          "color": "#9333ea",
          "number": "27",
          "points": 170,
          "wins": 3,
          "podiums": 7,
          "poles": 6,
          "fastestLaps": 5,
          "racesCount": 8,
          "dnfs": 0
        },
        {
          "id": "d_gaspar",
          "name": "Gaspar",
          "team": "Mercado Libre",
          "color": "#facc15",
          "number": "9",
          "points": 146,
          "wins": 2,
          "podiums": 6,
          "poles": 1,
          "fastestLaps": 0,
          "racesCount": 8,
          "dnfs": 0
        },
        {
          "id": "d_bagna",
          "name": "Bagna",
          "team": "Mercedes",
          "color": "#6b7280",
          "number": "144",
          "points": 124,
          "wins": 3,
          "podiums": 6,
          "poles": 1,
          "fastestLaps": 1,
          "racesCount": 6,
          "dnfs": 0
        },
        {
          "id": "d_marke",
          "name": "MarKE",
          "team": "El Mango",
          "color": "#d97706",
          "number": "35",
          "points": 120,
          "wins": 0,
          "podiums": 4,
          "poles": 0,
          "fastestLaps": 2,
          "racesCount": 8,
          "dnfs": 0
        },
        {
          "id": "d_kiwi",
          "name": "Kiwi",
          "team": "McLaren",
          "color": "#2563eb",
          "number": "25",
          "points": 91,
          "wins": 0,
          "podiums": 1,
          "poles": 0,
          "fastestLaps": 0,
          "racesCount": 8,
          "dnfs": 0
        },
        {
          "id": "d_nauta",
          "name": "Nauta",
          "team": "GPT",
          "color": "#dc2626",
          "number": "67",
          "points": 45,
          "wins": 0,
          "podiums": 0,
          "poles": 0,
          "fastestLaps": 0,
          "racesCount": 7,
          "dnfs": 1
        },
        {
          "id": "d_peluca",
          "name": "Peluca",
          "team": "Privado",
          "color": "#10b981",
          "number": "03",
          "points": 32,
          "wins": 0,
          "podiums": 0,
          "poles": 0,
          "fastestLaps": 0,
          "racesCount": 4,
          "dnfs": 0
        },
        {
          "id": "d_julian_gimenez",
          "name": "Julian Gimenez",
          "team": "JM Motorsport",
          "color": "#b5a21e",
          "number": "84",
          "points": 0,
          "wins": 0,
          "podiums": 0,
          "poles": 0,
          "fastestLaps": 0,
          "racesCount": 0,
          "dnfs": 0
        }
      ],
      "constructors": [
        {
          "name": "Nerv",
          "color": "#9333ea",
          "points": 170,
          "wins": 3
        },
        {
          "name": "Mercado Libre",
          "color": "#facc15",
          "points": 146,
          "wins": 2
        },
        {
          "name": "Mercedes",
          "color": "#6b7280",
          "points": 124,
          "wins": 3
        },
        {
          "name": "El Mango",
          "color": "#d97706",
          "points": 120,
          "wins": 0
        },
        {
          "name": "McLaren",
          "color": "#2563eb",
          "points": 91,
          "wins": 0
        },
        {
          "name": "GPT",
          "color": "#dc2626",
          "points": 45,
          "wins": 0
        },
        {
          "name": "Privado",
          "color": "#10b981",
          "points": 32,
          "wins": 0
        },
        {
          "name": "JM Motorsport",
          "color": "#b5a21e",
          "points": 0,
          "wins": 0
        }
      ],
      "races": [
        {
          "id": "r_s1_01_lilski_road_america",
          "round": 1,
          "circuit": "GP de Road America",
          "trackId": "lilski_road_america",
          "folder": "road america",
          "date": "2026-12-01",
          "raceLaps": 10,
          "sourceFile": "road america/2026_12_1_3_9_RACE.json",
          "fastestLapDriverId": "d_antsaws",
          "fastestLapTime": 158018,
          "poleDriverId": "d_antsaws",
          "poleTime": 158501,
          "car": "ks_mazda_mx5_cup",
          "grid": {
            "d_antsaws": 1,
            "d_marke": 2,
            "d_gaspar": 3,
            "d_kiwi": 4,
            "d_nauta": 5
          },
          "qualiTimes": {
            "d_antsaws": 158501,
            "d_marke": 163047,
            "d_gaspar": 163480,
            "d_kiwi": 164313
          },
          "lapTimes": {
            "d_antsaws": [
              168027,
              163727,
              159649,
              163716,
              158188,
              161600,
              159051,
              159628,
              158018,
              162615
            ],
            "d_gaspar": [
              171443,
              162893,
              160679,
              162560,
              161552,
              161872,
              163018,
              160246,
              161069,
              161188
            ],
            "d_kiwi": [
              175955,
              162484,
              161821,
              166753,
              162618,
              161919,
              164767,
              169368,
              166419
            ],
            "d_marke": [
              170416,
              307697,
              165342,
              161198,
              160041,
              164844,
              161145,
              160433,
              168042
            ],
            "d_nauta": [
              188508,
              197226,
              193275,
              196271,
              200460,
              199876,
              204940,
              202173
            ]
          },
          "lapCuts": {},
          "contacts": {
            "d_antsaws": {
              "car": 2,
              "wall": 0
            },
            "d_gaspar": {
              "car": 0,
              "wall": 0
            },
            "d_kiwi": {
              "car": 4,
              "wall": 0
            },
            "d_marke": {
              "car": 1,
              "wall": 0
            },
            "d_nauta": {
              "car": 5,
              "wall": 6
            }
          },
          "incidentPoints": {
            "d_antsaws": 2,
            "d_gaspar": 0,
            "d_kiwi": 5,
            "d_marke": 1,
            "d_nauta": 14
          },
          "flBonus": true,
          "poleBonus": true,
          "results": [
            {
              "driverId": "d_antsaws",
              "position": 1,
              "dnf": false,
              "laps": 10,
              "bestLap": 158018,
              "totalTime": 1614221
            },
            {
              "driverId": "d_gaspar",
              "position": 2,
              "dnf": false,
              "laps": 10,
              "bestLap": 160246,
              "totalTime": 1626494
            },
            {
              "driverId": "d_kiwi",
              "position": 3,
              "dnf": false,
              "laps": 9,
              "bestLap": 161821,
              "totalTime": 1492155
            },
            {
              "driverId": "d_marke",
              "position": 4,
              "dnf": false,
              "laps": 9,
              "bestLap": 160041,
              "totalTime": 1619130
            },
            {
              "driverId": "d_nauta",
              "position": 5,
              "dnf": false,
              "laps": 8,
              "bestLap": 188508,
              "totalTime": 1582777
            }
          ],
          "cleanBonus": true,
          "cleanMaxPoints": 3
        },
        {
          "id": "r_s1_02_magione",
          "round": 2,
          "circuit": "GP de Magione",
          "trackId": "magione",
          "folder": "magione",
          "date": "2026-12-01",
          "raceLaps": 8,
          "sourceFile": "magione/2026_12_1_3_55_RACE.json",
          "fastestLapDriverId": "d_marke",
          "fastestLapTime": 85714,
          "poleDriverId": "d_antsaws",
          "poleTime": 85648,
          "car": "ks_mazda_mx5_cup",
          "grid": {
            "d_antsaws": 1,
            "d_gaspar": 2,
            "d_marke": 3,
            "d_kiwi": 4,
            "d_nauta": 5
          },
          "qualiTimes": {
            "d_antsaws": 85648,
            "d_gaspar": 87044,
            "d_marke": 87285,
            "d_kiwi": 88298,
            "d_nauta": 94935
          },
          "lapTimes": {
            "d_gaspar": [
              92267,
              86429,
              86249,
              87105,
              87047,
              86214,
              87911,
              86996
            ],
            "d_antsaws": [
              92870,
              87617,
              88567,
              86738,
              87780,
              86130,
              87790,
              86334
            ],
            "d_marke": [
              93533,
              86321,
              86699,
              86173,
              87467,
              85714,
              91401,
              91845
            ],
            "d_kiwi": [
              94882,
              86275,
              90631,
              87994,
              91396,
              88818,
              92128,
              87557
            ],
            "d_nauta": [
              98361,
              94540,
              94065,
              93500,
              92482,
              100567,
              94676,
              110703
            ]
          },
          "lapCuts": {},
          "contacts": {
            "d_gaspar": {
              "car": 2,
              "wall": 0
            },
            "d_antsaws": {
              "car": 1,
              "wall": 0
            },
            "d_marke": {
              "car": 3,
              "wall": 0
            },
            "d_kiwi": {
              "car": 1,
              "wall": 0
            },
            "d_nauta": {
              "car": 1,
              "wall": 0
            }
          },
          "incidentPoints": {
            "d_gaspar": 2,
            "d_antsaws": 1,
            "d_marke": 3,
            "d_kiwi": 1,
            "d_nauta": 1
          },
          "flBonus": true,
          "poleBonus": true,
          "results": [
            {
              "driverId": "d_gaspar",
              "position": 1,
              "dnf": false,
              "laps": 8,
              "bestLap": 86214,
              "totalTime": 700200
            },
            {
              "driverId": "d_antsaws",
              "position": 2,
              "dnf": false,
              "laps": 8,
              "bestLap": 86130,
              "totalTime": 703822
            },
            {
              "driverId": "d_marke",
              "position": 3,
              "dnf": false,
              "laps": 8,
              "bestLap": 85714,
              "totalTime": 709132
            },
            {
              "driverId": "d_kiwi",
              "position": 4,
              "dnf": false,
              "laps": 8,
              "bestLap": 86275,
              "totalTime": 719697
            },
            {
              "driverId": "d_nauta",
              "position": 5,
              "dnf": false,
              "laps": 8,
              "bestLap": 92482,
              "totalTime": 778905
            }
          ],
          "cleanBonus": true,
          "cleanMaxPoints": 3
        },
        {
          "id": "r_s1_03_rt_lime_rock_park",
          "round": 3,
          "circuit": "GP de Lime Rock Park",
          "trackId": "rt_lime_rock_park",
          "folder": "lime rock park",
          "date": "2026-12-01",
          "manual": true,
          "raceLaps": 10,
          "sourceFile": "lime rock park/resultados.json",
          "fastestLapDriverId": "d_antsaws",
          "fastestLapTime": 61077,
          "poleDriverId": "d_antsaws",
          "poleTime": null,
          "car": "ks_mazda_mx5_cup",
          "grid": null,
          "qualiTimes": null,
          "lapTimes": {
            "d_antsaws": [
              72325,
              64712,
              63436,
              62287,
              69011,
              62734,
              61077,
              63818,
              61298,
              62690
            ],
            "d_gaspar": [
              73686,
              64647,
              62927,
              62508,
              63269,
              63488,
              62719,
              63114,
              62936,
              71201
            ],
            "d_bagna": [
              79850,
              65227,
              63719,
              65483,
              65433,
              63864,
              63245,
              62731,
              64456,
              63091
            ],
            "d_marke": [
              74797,
              67389,
              65536,
              66504,
              65444,
              66119,
              63581,
              65874,
              64145,
              63388
            ],
            "d_kiwi": [
              79757,
              71713,
              69430,
              67434,
              68068,
              68023,
              66549,
              67683,
              67209,
              64808
            ]
          },
          "lapCuts": {},
          "contacts": null,
          "flBonus": true,
          "poleBonus": true,
          "results": [
            {
              "driverId": "d_antsaws",
              "position": 1,
              "dnf": false,
              "laps": 10,
              "bestLap": 61077,
              "totalTime": 643388
            },
            {
              "driverId": "d_gaspar",
              "position": 2,
              "dnf": false,
              "laps": 10,
              "bestLap": 62508,
              "totalTime": 650491
            },
            {
              "driverId": "d_bagna",
              "position": 3,
              "dnf": false,
              "laps": 10,
              "bestLap": 62731,
              "totalTime": 657099
            },
            {
              "driverId": "d_marke",
              "position": 4,
              "dnf": false,
              "laps": 10,
              "bestLap": 63388,
              "totalTime": 662777
            },
            {
              "driverId": "d_kiwi",
              "position": 5,
              "dnf": false,
              "laps": 10,
              "bestLap": 64808,
              "totalTime": 690674
            },
            {
              "driverId": "d_nauta",
              "position": 6,
              "dnf": true,
              "laps": null,
              "bestLap": null,
              "totalTime": null
            }
          ],
          "replay": {
            "recordedBy": "d_gaspar",
            "source": "AC_011226-233209_R_ks_mazda_mx5_cup_rt_lime_rock_park_chicane.acreplay"
          },
          "offs": [
            {
              "driverId": "d_bagna",
              "kind": "off",
              "lap": 1,
              "ms": 30420,
              "x": -157,
              "z": -93,
              "seconds": 2.8,
              "minSpeed": 40
            },
            {
              "driverId": "d_marke",
              "kind": "off",
              "lap": 1,
              "ms": 44640,
              "x": 163.5,
              "z": -357.6,
              "seconds": 1,
              "minSpeed": 77
            },
            {
              "driverId": "d_kiwi",
              "kind": "off",
              "lap": 2,
              "ms": 86580,
              "x": -391.8,
              "z": 146.2,
              "seconds": 1.6,
              "minSpeed": 84
            },
            {
              "driverId": "d_kiwi",
              "kind": "off",
              "lap": 2,
              "ms": 101700,
              "x": -150.5,
              "z": -83.5,
              "seconds": 1.6,
              "minSpeed": 89
            },
            {
              "driverId": "d_marke",
              "kind": "off",
              "lap": 4,
              "ms": 228150,
              "x": -151,
              "z": -83.4,
              "seconds": 1.3,
              "minSpeed": 84
            },
            {
              "driverId": "d_antsaws",
              "kind": "off",
              "lap": 5,
              "ms": 313650,
              "x": 383.4,
              "z": 73,
              "seconds": 3.1,
              "minSpeed": 48
            },
            {
              "driverId": "d_marke",
              "kind": "off",
              "lap": 8,
              "ms": 476640,
              "x": -408.1,
              "z": 118.3,
              "seconds": 4.5,
              "minSpeed": 74
            },
            {
              "driverId": "d_kiwi",
              "kind": "off",
              "lap": 8,
              "ms": 497340,
              "x": -380.8,
              "z": 157.7,
              "seconds": 1.3,
              "minSpeed": 50
            }
          ],
          "recorrido": "data/recorridos/r_s1_03_rt_lime_rock_park.json",
          "overtakes": [
            {
              "t": 4,
              "lap": 0,
              "by": "d_marke",
              "on": "d_kiwi",
              "kind": "start",
              "x": -81,
              "z": 171,
              "f": 0.994
            },
            {
              "t": 7.25,
              "lap": 1,
              "by": "d_marke",
              "on": "d_bagna",
              "kind": "start",
              "x": -159,
              "z": 174,
              "f": 0.019
            },
            {
              "t": 30,
              "lap": 1,
              "by": "d_kiwi",
              "on": "d_bagna",
              "kind": "pass",
              "x": -158,
              "z": -83,
              "f": 0.322
            },
            {
              "t": 87.75,
              "lap": 2,
              "by": "d_bagna",
              "on": "d_kiwi",
              "kind": "pass",
              "x": -395,
              "z": 115,
              "f": 0.119
            },
            {
              "t": 316.5,
              "lap": 5,
              "by": "d_gaspar",
              "on": "d_antsaws",
              "kind": "pass",
              "x": 362,
              "z": 127,
              "f": 0.841
            },
            {
              "t": 360.25,
              "lap": 6,
              "by": "d_bagna",
              "on": "d_marke",
              "kind": "pass",
              "x": -154,
              "z": -73,
              "f": 0.317
            },
            {
              "t": 630.25,
              "lap": 10,
              "by": "d_antsaws",
              "on": "d_gaspar",
              "kind": "pass",
              "x": 417,
              "z": 6,
              "f": 0.793
            }
          ]
        },
        {
          "id": "r_s1_04_vir",
          "round": 4,
          "circuit": "GP de Virginia",
          "trackId": "vir",
          "folder": "virginia international raceway north",
          "date": "2026-12-02",
          "raceLaps": 8,
          "sourceFile": "virginia international raceway north/2026_12_2_1_16_RACE.json",
          "fastestLapDriverId": "d_antsaws",
          "fastestLapTime": 101163,
          "poleDriverId": "d_gaspar",
          "poleTime": 103426,
          "car": "ks_mazda_mx5_cup",
          "grid": {
            "d_gaspar": 1,
            "d_antsaws": 2,
            "d_marke": 3,
            "d_bagna": 4,
            "d_kiwi": 5
          },
          "qualiTimes": {
            "d_gaspar": 103426,
            "d_antsaws": 104570,
            "d_marke": 107183
          },
          "lapTimes": {
            "d_gaspar": [
              116014,
              115358,
              104268,
              103333,
              104055,
              102627,
              101992,
              101926
            ],
            "d_antsaws": [
              124005,
              104831,
              107125,
              104361,
              103679,
              103376,
              101163,
              101979
            ],
            "d_bagna": [
              123027,
              107185,
              105944,
              103530,
              107072,
              106252,
              104194,
              104635
            ],
            "d_marke": [
              119181,
              106083,
              111388,
              104721,
              105039,
              107693,
              111558,
              103927
            ],
            "d_kiwi": [
              126815,
              116966,
              114428,
              109946,
              113105,
              114789,
              116667,
              116487
            ]
          },
          "lapCuts": {},
          "contacts": {
            "d_gaspar": {
              "car": 1,
              "wall": 0
            },
            "d_antsaws": {
              "car": 3,
              "wall": 0
            },
            "d_bagna": {
              "car": 2,
              "wall": 0
            },
            "d_marke": {
              "car": 2,
              "wall": 0
            },
            "d_kiwi": {
              "car": 3,
              "wall": 0
            }
          },
          "incidentPoints": {
            "d_gaspar": 2,
            "d_antsaws": 4,
            "d_bagna": 2,
            "d_marke": 2,
            "d_kiwi": 3
          },
          "flBonus": true,
          "poleBonus": true,
          "results": [
            {
              "driverId": "d_gaspar",
              "position": 1,
              "dnf": false,
              "laps": 8,
              "bestLap": 101926,
              "totalTime": 849559
            },
            {
              "driverId": "d_antsaws",
              "position": 2,
              "dnf": false,
              "laps": 8,
              "bestLap": 101163,
              "totalTime": 850510
            },
            {
              "driverId": "d_bagna",
              "position": 3,
              "dnf": false,
              "laps": 8,
              "bestLap": 103530,
              "totalTime": 861849
            },
            {
              "driverId": "d_marke",
              "position": 4,
              "dnf": false,
              "laps": 8,
              "bestLap": 103927,
              "totalTime": 869574
            },
            {
              "driverId": "d_kiwi",
              "position": 5,
              "dnf": false,
              "laps": 8,
              "bestLap": 109946,
              "totalTime": 929221
            }
          ],
          "cleanBonus": true,
          "cleanMaxPoints": 3
        },
        {
          "id": "r_s1_05_rt_oulton_park",
          "round": 5,
          "circuit": "GP de Oulton Park",
          "trackId": "rt_oulton_park",
          "folder": "oulton park",
          "date": "2026-12-02",
          "raceLaps": 8,
          "sourceFile": "oulton park/2026_12_2_23_59_RACE.json",
          "fastestLapDriverId": "d_antsaws",
          "fastestLapTime": 69727,
          "poleDriverId": "d_antsaws",
          "poleTime": 71384,
          "car": "ks_mazda_mx5_cup",
          "grid": {
            "d_antsaws": 1,
            "d_marke": 2,
            "d_gaspar": 3,
            "d_bagna": 4,
            "d_kiwi": 5,
            "d_peluca": 6,
            "d_nauta": 7
          },
          "qualiTimes": {
            "d_antsaws": 71384,
            "d_marke": 72070,
            "d_gaspar": 72191,
            "d_bagna": 72320,
            "d_kiwi": 74231,
            "d_peluca": 75699,
            "d_nauta": 78268
          },
          "lapTimes": {
            "d_bagna": [
              84580,
              72802,
              70606,
              71663,
              72039,
              72099,
              71027,
              70932
            ],
            "d_marke": [
              86380,
              72680,
              71570,
              70932,
              71536,
              70665,
              71235,
              71640
            ],
            "d_antsaws": [
              83249,
              71868,
              72854,
              71930,
              75598,
              70548,
              69727,
              71835
            ],
            "d_gaspar": [
              83868,
              72234,
              71000,
              71589,
              73440,
              74484,
              72193,
              79710
            ],
            "d_kiwi": [
              86005,
              75507,
              75996,
              78678,
              78750,
              73493,
              73978,
              74989
            ],
            "d_peluca": [
              89234,
              76691,
              76305,
              75213,
              78470,
              76026,
              76428,
              80203
            ],
            "d_nauta": [
              91779,
              77053,
              75497,
              75521,
              76593,
              85621,
              79606,
              74057
            ]
          },
          "lapCuts": {},
          "contacts": {
            "d_bagna": {
              "car": 2,
              "wall": 0
            },
            "d_marke": {
              "car": 3,
              "wall": 1
            },
            "d_antsaws": {
              "car": 5,
              "wall": 1
            },
            "d_gaspar": {
              "car": 3,
              "wall": 0
            },
            "d_kiwi": {
              "car": 3,
              "wall": 0
            },
            "d_peluca": {
              "car": 6,
              "wall": 3
            },
            "d_nauta": {
              "car": 2,
              "wall": 2
            }
          },
          "incidentPoints": {
            "d_bagna": 2,
            "d_marke": 5,
            "d_antsaws": 9,
            "d_gaspar": 3,
            "d_kiwi": 4,
            "d_peluca": 11,
            "d_nauta": 7
          },
          "flBonus": true,
          "poleBonus": true,
          "results": [
            {
              "driverId": "d_bagna",
              "position": 1,
              "dnf": false,
              "laps": 8,
              "bestLap": 70606,
              "totalTime": 585754
            },
            {
              "driverId": "d_marke",
              "position": 2,
              "dnf": false,
              "laps": 8,
              "bestLap": 70665,
              "totalTime": 586626
            },
            {
              "driverId": "d_antsaws",
              "position": 3,
              "dnf": false,
              "laps": 8,
              "bestLap": 69727,
              "totalTime": 587608
            },
            {
              "driverId": "d_gaspar",
              "position": 4,
              "dnf": false,
              "laps": 8,
              "bestLap": 71000,
              "totalTime": 598513
            },
            {
              "driverId": "d_kiwi",
              "position": 5,
              "dnf": false,
              "laps": 8,
              "bestLap": 73493,
              "totalTime": 617414
            },
            {
              "driverId": "d_peluca",
              "position": 6,
              "dnf": false,
              "laps": 8,
              "bestLap": 75213,
              "totalTime": 628566
            },
            {
              "driverId": "d_nauta",
              "position": 7,
              "dnf": false,
              "laps": 8,
              "bestLap": 74057,
              "totalTime": 635752
            }
          ],
          "cleanBonus": true,
          "cleanMaxPoints": 3
        },
        {
          "id": "r_s1_06_tsukuba_circuit",
          "round": 6,
          "circuit": "GP de Tsukuba",
          "trackId": "tsukuba_circuit",
          "folder": "tsukuba",
          "date": "2026-12-03",
          "raceLaps": 10,
          "sourceFile": "tsukuba/2026_12_3_0_59_RACE.json",
          "fastestLapDriverId": "d_antsaws",
          "fastestLapTime": 63671,
          "poleDriverId": "d_antsaws",
          "poleTime": 64356,
          "car": "ks_mazda_mx5_cup",
          "grid": {
            "d_antsaws": 1,
            "d_marke": 2,
            "d_bagna": 3,
            "d_gaspar": 4,
            "d_kiwi": 5,
            "d_peluca": 6,
            "d_nauta": 7
          },
          "qualiTimes": {
            "d_antsaws": 64356,
            "d_marke": 64999,
            "d_bagna": 65239,
            "d_gaspar": 65593,
            "d_kiwi": 67816,
            "d_peluca": 67911,
            "d_nauta": 76738
          },
          "lapTimes": {
            "d_antsaws": [
              73630,
              67330,
              65066,
              64132,
              63671,
              64195,
              64302,
              64408,
              64230,
              64368
            ],
            "d_marke": [
              73917,
              66690,
              64935,
              64629,
              68391,
              66275,
              64928,
              64649,
              65505,
              64395
            ],
            "d_bagna": [
              76228,
              66219,
              66298,
              65409,
              67229,
              65127,
              65457,
              71460,
              68273,
              65334
            ],
            "d_gaspar": [
              74303,
              67727,
              70328,
              64875,
              65016,
              65421,
              65510,
              71697,
              66572,
              66639
            ],
            "d_kiwi": [
              80706,
              70249,
              68095,
              66335,
              66409,
              66966,
              66987,
              66649,
              66592,
              67861
            ],
            "d_peluca": [
              82321,
              69386,
              66706,
              70102,
              67596,
              68841,
              71005,
              71645,
              67782,
              69228
            ],
            "d_nauta": [
              78641,
              79202,
              68164,
              74201,
              69672,
              67203,
              67148,
              70490,
              67799,
              70297
            ]
          },
          "lapCuts": {},
          "contacts": {
            "d_antsaws": {
              "car": 2,
              "wall": 0
            },
            "d_marke": {
              "car": 5,
              "wall": 2
            },
            "d_bagna": {
              "car": 5,
              "wall": 2
            },
            "d_gaspar": {
              "car": 3,
              "wall": 0
            },
            "d_kiwi": {
              "car": 8,
              "wall": 0
            },
            "d_peluca": {
              "car": 6,
              "wall": 3
            },
            "d_nauta": {
              "car": 5,
              "wall": 1
            }
          },
          "incidentPoints": {
            "d_antsaws": 2,
            "d_marke": 11,
            "d_bagna": 10,
            "d_gaspar": 3,
            "d_kiwi": 14,
            "d_peluca": 14,
            "d_nauta": 11
          },
          "flBonus": true,
          "poleBonus": true,
          "results": [
            {
              "driverId": "d_antsaws",
              "position": 1,
              "dnf": false,
              "laps": 10,
              "bestLap": 63671,
              "totalTime": 655329
            },
            {
              "driverId": "d_marke",
              "position": 2,
              "dnf": false,
              "laps": 10,
              "bestLap": 64395,
              "totalTime": 664299
            },
            {
              "driverId": "d_bagna",
              "position": 3,
              "dnf": false,
              "laps": 10,
              "bestLap": 65127,
              "totalTime": 677033
            },
            {
              "driverId": "d_gaspar",
              "position": 4,
              "dnf": false,
              "laps": 10,
              "bestLap": 64875,
              "totalTime": 678071
            },
            {
              "driverId": "d_kiwi",
              "position": 5,
              "dnf": false,
              "laps": 10,
              "bestLap": 66335,
              "totalTime": 686859
            },
            {
              "driverId": "d_peluca",
              "position": 6,
              "dnf": false,
              "laps": 10,
              "bestLap": 66706,
              "totalTime": 704609
            },
            {
              "driverId": "d_nauta",
              "position": 7,
              "dnf": false,
              "laps": 10,
              "bestLap": 67148,
              "totalTime": 712827
            }
          ],
          "cleanBonus": true,
          "cleanMaxPoints": 3
        },
        {
          "id": "r_s1_07_okayama",
          "round": 7,
          "circuit": "GP de Okayama",
          "trackId": "okayama",
          "folder": "okayama",
          "date": "2026-12-03",
          "manual": true,
          "raceLaps": 10,
          "sourceFile": "okayama/resultados.json",
          "fastestLapDriverId": "d_bagna",
          "fastestLapTime": 62182,
          "poleDriverId": "d_antsaws",
          "poleTime": null,
          "car": "ks_mazda_mx5_cup",
          "grid": null,
          "qualiTimes": null,
          "lapTimes": {
            "d_bagna": [
              74881,
              65068,
              65084,
              63353,
              63245,
              63694,
              63090,
              62182,
              62188,
              62892
            ],
            "d_antsaws": [
              73597,
              70372,
              64469,
              63130,
              64282,
              62992,
              62238,
              64120,
              62990,
              63014
            ],
            "d_gaspar": [
              74911,
              66758,
              63691,
              63640,
              64067,
              62597,
              64272,
              65371,
              64036,
              64238
            ],
            "d_kiwi": [
              75711,
              65750,
              64967,
              64631,
              64195,
              62604,
              63058,
              65120,
              65173,
              63824
            ],
            "d_marke": [
              74230,
              68388,
              64868,
              63701,
              62863,
              62294,
              63714,
              66058,
              65028,
              65461
            ],
            "d_peluca": [
              78028,
              65699,
              69770,
              64879,
              65520,
              68028,
              65489,
              66461,
              64248,
              70794
            ],
            "d_nauta": [
              77547,
              70975,
              72877,
              71474,
              66788,
              66966,
              67457,
              69645,
              65521
            ]
          },
          "lapCuts": {},
          "contacts": null,
          "flBonus": true,
          "poleBonus": true,
          "results": [
            {
              "driverId": "d_bagna",
              "position": 1,
              "dnf": false,
              "laps": 10,
              "bestLap": 62182,
              "totalTime": 645677
            },
            {
              "driverId": "d_antsaws",
              "position": 2,
              "dnf": false,
              "laps": 10,
              "bestLap": 62238,
              "totalTime": 651205
            },
            {
              "driverId": "d_gaspar",
              "position": 3,
              "dnf": false,
              "laps": 10,
              "bestLap": 62597,
              "totalTime": 653567
            },
            {
              "driverId": "d_kiwi",
              "position": 4,
              "dnf": false,
              "laps": 10,
              "bestLap": 62604,
              "totalTime": 655032
            },
            {
              "driverId": "d_marke",
              "position": 5,
              "dnf": false,
              "laps": 10,
              "bestLap": 62294,
              "totalTime": 656604
            },
            {
              "driverId": "d_peluca",
              "position": 6,
              "dnf": false,
              "laps": 10,
              "bestLap": 64248,
              "totalTime": 678914
            },
            {
              "driverId": "d_nauta",
              "position": 7,
              "dnf": false,
              "laps": 9,
              "bestLap": 65521,
              "totalTime": null
            }
          ],
          "replay": {
            "recordedBy": "d_gaspar",
            "source": "AC_031226-225325_R_ks_mazda_mx5_cup_okayama_circuit_piper.acreplay"
          },
          "offs": [
            {
              "driverId": "d_nauta",
              "kind": "off",
              "lap": 2,
              "ms": 84060,
              "x": -129.6,
              "z": 162.9,
              "seconds": 3.3,
              "minSpeed": 46
            },
            {
              "driverId": "d_nauta",
              "kind": "spin",
              "lap": 3,
              "ms": 153630,
              "x": -104.5,
              "z": 207.7,
              "seconds": 3.7,
              "minSpeed": 14
            },
            {
              "driverId": "d_nauta",
              "kind": "off",
              "lap": 3,
              "ms": 171900,
              "x": 68.5,
              "z": 62,
              "seconds": 0.7,
              "minSpeed": 102
            },
            {
              "driverId": "d_peluca",
              "kind": "off",
              "lap": 3,
              "ms": 176310,
              "x": 393.6,
              "z": 57.9,
              "seconds": 1.9,
              "minSpeed": 39
            },
            {
              "driverId": "d_nauta",
              "kind": "spin",
              "lap": 4,
              "ms": 226800,
              "x": -115.6,
              "z": 194.5,
              "seconds": 2.3,
              "minSpeed": 24
            },
            {
              "driverId": "d_marke",
              "kind": "off",
              "lap": 10,
              "ms": 596430,
              "x": -112.5,
              "z": 198.3,
              "seconds": 1.4,
              "minSpeed": 43
            },
            {
              "driverId": "d_peluca",
              "kind": "off",
              "lap": 10,
              "ms": 661050,
              "x": 538.4,
              "z": 169.7,
              "seconds": 2.5,
              "minSpeed": 41
            }
          ],
          "recorrido": "data/recorridos/r_s1_07_okayama.json",
          "overtakes": [
            {
              "t": 3,
              "lap": 0,
              "by": "d_gaspar",
              "on": "d_bagna",
              "kind": "start",
              "x": 164,
              "z": 188,
              "f": 0.976
            },
            {
              "t": 4,
              "lap": 0,
              "by": "d_marke",
              "on": "d_antsaws",
              "kind": "start",
              "x": 124,
              "z": 192,
              "f": 0.989
            },
            {
              "t": 17.25,
              "lap": 1,
              "by": "d_antsaws",
              "on": "d_marke",
              "kind": "start",
              "x": -79,
              "z": 76,
              "f": 0.156
            },
            {
              "t": 41,
              "lap": 1,
              "by": "d_bagna",
              "on": "d_gaspar",
              "kind": "pass",
              "x": 384,
              "z": 58,
              "f": 0.495
            },
            {
              "t": 73.25,
              "lap": 1,
              "by": "d_gaspar",
              "on": "d_bagna",
              "kind": "pass",
              "x": 171,
              "z": 192,
              "f": 0.974
            },
            {
              "t": 86,
              "lap": 2,
              "by": "d_peluca",
              "on": "d_nauta",
              "kind": "pass",
              "x": -116,
              "z": 133,
              "f": 0.122
            },
            {
              "t": 108.5,
              "lap": 2,
              "by": "d_marke",
              "on": "d_antsaws",
              "kind": "pass",
              "x": 344,
              "z": 15,
              "f": 0.54
            },
            {
              "t": 115,
              "lap": 2,
              "by": "d_bagna",
              "on": "d_antsaws",
              "kind": "pass",
              "x": 324,
              "z": -56,
              "f": 0.621
            },
            {
              "t": 125,
              "lap": 2,
              "by": "d_gaspar",
              "on": "d_antsaws",
              "kind": "pass",
              "x": 547,
              "z": 54,
              "f": 0.763
            },
            {
              "t": 128.25,
              "lap": 2,
              "by": "d_bagna",
              "on": "d_marke",
              "kind": "pass",
              "x": 524,
              "z": 168,
              "f": 0.829
            },
            {
              "t": 130.25,
              "lap": 2,
              "by": "d_kiwi",
              "on": "d_antsaws",
              "kind": "pass",
              "x": 514,
              "z": 165,
              "f": 0.832
            },
            {
              "t": 131.25,
              "lap": 2,
              "by": "d_gaspar",
              "on": "d_marke",
              "kind": "pass",
              "x": 480,
              "z": 172,
              "f": 0.851
            },
            {
              "t": 132.25,
              "lap": 2,
              "by": "d_kiwi",
              "on": "d_marke",
              "kind": "pass",
              "x": 457,
              "z": 168,
              "f": 0.861
            },
            {
              "t": 133,
              "lap": 2,
              "by": "d_kiwi",
              "on": "d_gaspar",
              "kind": "pass",
              "x": 433,
              "z": 169,
              "f": 0.872
            },
            {
              "t": 138,
              "lap": 2,
              "by": "d_peluca",
              "on": "d_antsaws",
              "kind": "pass",
              "x": 328,
              "z": 181,
              "f": 0.915
            },
            {
              "t": 151,
              "lap": 3,
              "by": "d_antsaws",
              "on": "d_peluca",
              "kind": "pass",
              "x": -112,
              "z": 161,
              "f": 0.107
            },
            {
              "t": 173.5,
              "lap": 3,
              "by": "d_gaspar",
              "on": "d_kiwi",
              "kind": "pass",
              "x": 382,
              "z": 53,
              "f": 0.499
            },
            {
              "t": 281.75,
              "lap": 5,
              "by": "d_marke",
              "on": "d_kiwi",
              "kind": "pass",
              "x": -61,
              "z": 47,
              "f": 0.173
            },
            {
              "t": 425,
              "lap": 7,
              "by": "d_marke",
              "on": "d_gaspar",
              "kind": "pass",
              "x": 347,
              "z": 86,
              "f": 0.456
            },
            {
              "t": 455.25,
              "lap": 7,
              "by": "d_gaspar",
              "on": "d_marke",
              "kind": "pass",
              "x": 302,
              "z": 182,
              "f": 0.925
            },
            {
              "t": 464,
              "lap": 8,
              "by": "d_antsaws",
              "on": "d_kiwi",
              "kind": "pass",
              "x": -39,
              "z": 208,
              "f": 0.049
            },
            {
              "t": 473.25,
              "lap": 8,
              "by": "d_marke",
              "on": "d_gaspar",
              "kind": "pass",
              "x": -17,
              "z": -6,
              "f": 0.209
            },
            {
              "t": 514.5,
              "lap": 8,
              "by": "d_gaspar",
              "on": "d_marke",
              "kind": "pass",
              "x": 493,
              "z": 170,
              "f": 0.844
            },
            {
              "t": 516,
              "lap": 8,
              "by": "d_antsaws",
              "on": "d_marke",
              "kind": "pass",
              "x": 457,
              "z": 172,
              "f": 0.861
            },
            {
              "t": 517.5,
              "lap": 8,
              "by": "d_antsaws",
              "on": "d_gaspar",
              "kind": "pass",
              "x": 407,
              "z": 176,
              "f": 0.883
            },
            {
              "t": 524,
              "lap": 8,
              "by": "d_kiwi",
              "on": "d_marke",
              "kind": "pass",
              "x": 183,
              "z": 190,
              "f": 0.97
            },
            {
              "t": 534.25,
              "lap": 9,
              "by": "d_marke",
              "on": "d_kiwi",
              "kind": "pass",
              "x": -106,
              "z": 127,
              "f": 0.128
            },
            {
              "t": 545,
              "lap": 9,
              "by": "d_marke",
              "on": "d_gaspar",
              "kind": "pass",
              "x": 67,
              "z": 77,
              "f": 0.305
            },
            {
              "t": 546.75,
              "lap": 9,
              "by": "d_gaspar",
              "on": "d_marke",
              "kind": "pass",
              "x": 99,
              "z": 97,
              "f": 0.33
            },
            {
              "t": 596.75,
              "lap": 10,
              "by": "d_kiwi",
              "on": "d_marke",
              "kind": "pass",
              "x": -107,
              "z": 189,
              "f": 0.089
            }
          ]
        },
        {
          "id": "r_s1_08_summit_point_main",
          "round": 8,
          "circuit": "GP de Summit Point Main",
          "trackId": "summit_point_main",
          "folder": "summit point",
          "date": "2026-12-04",
          "manual": true,
          "raceLaps": 8,
          "sourceFile": "summit point/resultados.json",
          "fastestLapDriverId": "d_marke",
          "fastestLapTime": 84609,
          "poleDriverId": "d_bagna",
          "poleTime": null,
          "car": "ks_mazda_mx5_cup",
          "grid": null,
          "qualiTimes": null,
          "lapTimes": {
            "d_bagna": [
              101590,
              85958,
              86700,
              86490,
              85346,
              85293,
              86859,
              85206
            ],
            "d_marke": [
              105231,
              88965,
              85880,
              86330,
              85562,
              87321,
              85885,
              84609
            ],
            "d_gaspar": [
              105840,
              90643,
              88512,
              87875,
              86533,
              87432,
              87700,
              86181
            ],
            "d_antsaws": [
              112312,
              91916,
              87394,
              88170,
              86006,
              85016,
              84826,
              85545
            ],
            "d_kiwi": [
              111862,
              89277,
              96562,
              88988,
              91001,
              87956,
              88615,
              92174
            ],
            "d_peluca": [
              114189,
              98203,
              90820,
              91993,
              101476,
              91657,
              92878,
              91333
            ],
            "d_nauta": [
              115866,
              126892,
              98607,
              96316,
              94207,
              91988,
              127202
            ]
          },
          "lapCuts": {},
          "contacts": null,
          "flBonus": true,
          "poleBonus": true,
          "results": [
            {
              "driverId": "d_bagna",
              "position": 1,
              "dnf": false,
              "laps": 8,
              "bestLap": 85206,
              "totalTime": 703442
            },
            {
              "driverId": "d_marke",
              "position": 2,
              "dnf": false,
              "laps": 8,
              "bestLap": 84609,
              "totalTime": 709783
            },
            {
              "driverId": "d_gaspar",
              "position": 3,
              "dnf": false,
              "laps": 8,
              "bestLap": 86181,
              "totalTime": 720710
            },
            {
              "driverId": "d_antsaws",
              "position": 4,
              "dnf": false,
              "laps": 8,
              "bestLap": 84826,
              "totalTime": 721186
            },
            {
              "driverId": "d_kiwi",
              "position": 5,
              "dnf": false,
              "laps": 8,
              "bestLap": 87956,
              "totalTime": 746435
            },
            {
              "driverId": "d_peluca",
              "position": 6,
              "dnf": false,
              "laps": 8,
              "bestLap": 90820,
              "totalTime": 772548
            },
            {
              "driverId": "d_nauta",
              "position": 7,
              "dnf": false,
              "laps": 7,
              "bestLap": 91988,
              "totalTime": null
            }
          ],
          "replay": {
            "recordedBy": "d_gaspar",
            "source": "AC_031226-235002_R_ks_mazda_mx5_cup_summit_point_main_.acreplay"
          },
          "offs": [
            {
              "driverId": "d_nauta",
              "kind": "spin",
              "lap": 1,
              "ms": 28890,
              "x": 282.1,
              "z": 612,
              "seconds": 7.2,
              "minSpeed": 1
            },
            {
              "driverId": "d_bagna",
              "kind": "off",
              "lap": 1,
              "ms": 40500,
              "x": 390.2,
              "z": 126.4,
              "seconds": 2.9,
              "minSpeed": 74
            },
            {
              "driverId": "d_marke",
              "kind": "off",
              "lap": 1,
              "ms": 43920,
              "x": 364.2,
              "z": 102.3,
              "seconds": 0.6,
              "minSpeed": 67
            },
            {
              "driverId": "d_peluca",
              "kind": "off",
              "lap": 1,
              "ms": 60030,
              "x": 145,
              "z": -327.5,
              "seconds": 6.4,
              "minSpeed": 46
            },
            {
              "driverId": "d_kiwi",
              "kind": "off",
              "lap": 1,
              "ms": 64350,
              "x": 143.6,
              "z": -327.6,
              "seconds": 3.1,
              "minSpeed": 36
            },
            {
              "driverId": "d_antsaws",
              "kind": "off",
              "lap": 1,
              "ms": 64530,
              "x": 149.1,
              "z": -324.8,
              "seconds": 4.2,
              "minSpeed": 42
            },
            {
              "driverId": "d_nauta",
              "kind": "off",
              "lap": 1,
              "ms": 70740,
              "x": 107.7,
              "z": -323.9,
              "seconds": 1.9,
              "minSpeed": 47
            },
            {
              "driverId": "d_marke",
              "kind": "off",
              "lap": 2,
              "ms": 118080,
              "x": 347.1,
              "z": 684.3,
              "seconds": 0.9,
              "minSpeed": 48
            },
            {
              "driverId": "d_nauta",
              "kind": "spin",
              "lap": 2,
              "ms": 128430,
              "x": 352.8,
              "z": 684.4,
              "seconds": 8.1,
              "minSpeed": 0
            },
            {
              "driverId": "d_peluca",
              "kind": "off",
              "lap": 2,
              "ms": 161370,
              "x": 146.6,
              "z": -326,
              "seconds": 8.3,
              "minSpeed": 51
            },
            {
              "driverId": "d_antsaws",
              "kind": "off",
              "lap": 2,
              "ms": 171450,
              "x": 103,
              "z": -381.4,
              "seconds": 3.1,
              "minSpeed": 48
            },
            {
              "driverId": "d_nauta",
              "kind": "off",
              "lap": 2,
              "ms": 195120,
              "x": 120.5,
              "z": -328.6,
              "seconds": 2.3,
              "minSpeed": 32
            },
            {
              "driverId": "d_kiwi",
              "kind": "spin",
              "lap": 3,
              "ms": 249930,
              "x": 146.3,
              "z": -326.5,
              "seconds": 2.4,
              "minSpeed": 14
            },
            {
              "driverId": "d_nauta",
              "kind": "spin",
              "lap": 3,
              "ms": 293310,
              "x": 139,
              "z": -328.5,
              "seconds": 1.3,
              "minSpeed": 0
            },
            {
              "driverId": "d_kiwi",
              "kind": "off",
              "lap": 5,
              "ms": 417960,
              "x": 378.5,
              "z": 116.4,
              "seconds": 1.7,
              "minSpeed": 85
            },
            {
              "driverId": "d_peluca",
              "kind": "off",
              "lap": 5,
              "ms": 442350,
              "x": 150.9,
              "z": -323.8,
              "seconds": 3.2,
              "minSpeed": 33
            },
            {
              "driverId": "d_peluca",
              "kind": "off",
              "lap": 5,
              "ms": 466020,
              "x": 243.3,
              "z": -503.1,
              "seconds": 4,
              "minSpeed": 54
            },
            {
              "driverId": "d_nauta",
              "kind": "off",
              "lap": 5,
              "ms": 483660,
              "x": 152,
              "z": -323.3,
              "seconds": 2.3,
              "minSpeed": 30
            },
            {
              "driverId": "d_nauta",
              "kind": "spin",
              "lap": 7,
              "ms": 707040,
              "x": 712.7,
              "z": -227.5,
              "seconds": 9.4,
              "minSpeed": 0
            }
          ],
          "recorrido": "data/recorridos/r_s1_08_summit_point_main.json",
          "overtakes": [
            {
              "t": 3,
              "lap": 1,
              "by": "d_marke",
              "on": "d_bagna",
              "kind": "start",
              "x": 567,
              "z": 168,
              "f": 0.002
            },
            {
              "t": 4,
              "lap": 1,
              "by": "d_gaspar",
              "on": "d_kiwi",
              "kind": "start",
              "x": 567,
              "z": 168,
              "f": 0.002
            },
            {
              "t": 8.5,
              "lap": 1,
              "by": "d_gaspar",
              "on": "d_bagna",
              "kind": "start",
              "x": 528,
              "z": 275,
              "f": 0.029
            },
            {
              "t": 22.75,
              "lap": 1,
              "by": "d_nauta",
              "on": "d_antsaws",
              "kind": "start",
              "x": 349,
              "z": 675,
              "f": 0.153
            },
            {
              "t": 22.75,
              "lap": 1,
              "by": "d_bagna",
              "on": "d_gaspar",
              "kind": "start",
              "x": 329,
              "z": 670,
              "f": 0.164
            },
            {
              "t": 22.75,
              "lap": 1,
              "by": "d_bagna",
              "on": "d_marke",
              "kind": "start",
              "x": 329,
              "z": 670,
              "f": 0.164
            },
            {
              "t": 23.75,
              "lap": 1,
              "by": "d_marke",
              "on": "d_gaspar",
              "kind": "start",
              "x": 316,
              "z": 667,
              "f": 0.17
            },
            {
              "t": 23.75,
              "lap": 1,
              "by": "d_nauta",
              "on": "d_kiwi",
              "kind": "start",
              "x": 331,
              "z": 670,
              "f": 0.164
            },
            {
              "t": 24.5,
              "lap": 1,
              "by": "d_peluca",
              "on": "d_antsaws",
              "kind": "start",
              "x": 327,
              "z": 671,
              "f": 0.164
            },
            {
              "t": 25.25,
              "lap": 1,
              "by": "d_peluca",
              "on": "d_kiwi",
              "kind": "start",
              "x": 319,
              "z": 662,
              "f": 0.17
            },
            {
              "t": 25.5,
              "lap": 1,
              "by": "d_antsaws",
              "on": "d_kiwi",
              "kind": "start",
              "x": 317,
              "z": 666,
              "f": 0.17
            },
            {
              "t": 25.5,
              "lap": 1,
              "by": "d_nauta",
              "on": "d_gaspar",
              "kind": "start",
              "x": 315,
              "z": 646,
              "f": 0.178
            },
            {
              "t": 26.5,
              "lap": 1,
              "by": "d_peluca",
              "on": "d_gaspar",
              "kind": "start",
              "x": 307,
              "z": 643,
              "f": 0.182
            },
            {
              "t": 27.5,
              "lap": 1,
              "by": "d_peluca",
              "on": "d_nauta",
              "kind": "start",
              "x": 298,
              "z": 625,
              "f": 0.19
            },
            {
              "t": 29.5,
              "lap": 1,
              "by": "d_gaspar",
              "on": "d_nauta",
              "kind": "start",
              "x": 300,
              "z": 605,
              "f": 0.198
            },
            {
              "t": 31.75,
              "lap": 1,
              "by": "d_antsaws",
              "on": "d_nauta",
              "kind": "start",
              "x": 292,
              "z": 600,
              "f": 0.2
            },
            {
              "t": 34,
              "lap": 1,
              "by": "d_kiwi",
              "on": "d_nauta",
              "kind": "start",
              "x": 295,
              "z": 600,
              "f": 0.2
            },
            {
              "t": 42.5,
              "lap": 1,
              "by": "d_kiwi",
              "on": "d_antsaws",
              "kind": "pass",
              "x": 380,
              "z": 346,
              "f": 0.286
            },
            {
              "t": 48.5,
              "lap": 1,
              "by": "d_peluca",
              "on": "d_marke",
              "kind": "pass",
              "x": 302,
              "z": 46,
              "f": 0.391
            },
            {
              "t": 50.25,
              "lap": 1,
              "by": "d_gaspar",
              "on": "d_marke",
              "kind": "pass",
              "x": 278,
              "z": 14,
              "f": 0.401
            },
            {
              "t": 62.25,
              "lap": 1,
              "by": "d_gaspar",
              "on": "d_peluca",
              "kind": "pass",
              "x": 119,
              "z": -315,
              "f": 0.528
            },
            {
              "t": 64.25,
              "lap": 1,
              "by": "d_marke",
              "on": "d_peluca",
              "kind": "pass",
              "x": 103,
              "z": -312,
              "f": 0.536
            },
            {
              "t": 86.5,
              "lap": 1,
              "by": "d_kiwi",
              "on": "d_peluca",
              "kind": "pass",
              "x": 247,
              "z": -492,
              "f": 0.726
            },
            {
              "t": 94.75,
              "lap": 1,
              "by": "d_antsaws",
              "on": "d_peluca",
              "kind": "pass",
              "x": 478,
              "z": -411,
              "f": 0.798
            },
            {
              "t": 98,
              "lap": 1,
              "by": "d_marke",
              "on": "d_gaspar",
              "kind": "pass",
              "x": 680,
              "z": -130,
              "f": 0.916
            },
            {
              "t": 121,
              "lap": 2,
              "by": "d_gaspar",
              "on": "d_marke",
              "kind": "pass",
              "x": 321,
              "z": 658,
              "f": 0.172
            },
            {
              "t": 127.5,
              "lap": 2,
              "by": "d_antsaws",
              "on": "d_kiwi",
              "kind": "pass",
              "x": 308,
              "z": 648,
              "f": 0.18
            },
            {
              "t": 141.75,
              "lap": 2,
              "by": "d_gaspar",
              "on": "d_nauta",
              "kind": "error",
              "x": 290,
              "z": 27,
              "f": 0.397
            },
            {
              "t": 141.75,
              "lap": 2,
              "by": "d_antsaws",
              "on": "d_nauta",
              "kind": "error",
              "x": 412,
              "z": 171,
              "f": 0.337
            },
            {
              "t": 141.75,
              "lap": 2,
              "by": "d_marke",
              "on": "d_nauta",
              "kind": "error",
              "x": 295,
              "z": 35,
              "f": 0.395
            },
            {
              "t": 141.75,
              "lap": 2,
              "by": "d_kiwi",
              "on": "d_nauta",
              "kind": "error",
              "x": 425,
              "z": 206,
              "f": 0.325
            },
            {
              "t": 141.75,
              "lap": 2,
              "by": "d_peluca",
              "on": "d_nauta",
              "kind": "error",
              "x": 398,
              "z": 317,
              "f": 0.294
            },
            {
              "t": 141.75,
              "lap": 2,
              "by": "d_bagna",
              "on": "d_nauta",
              "kind": "error",
              "x": 158,
              "z": -193,
              "f": 0.466
            },
            {
              "t": 153.75,
              "lap": 2,
              "by": "d_marke",
              "on": "d_gaspar",
              "kind": "pass",
              "x": 122,
              "z": -314,
              "f": 0.526
            },
            {
              "t": 172,
              "lap": 2,
              "by": "d_kiwi",
              "on": "d_antsaws",
              "kind": "pass",
              "x": 103,
              "z": -393,
              "f": 0.669
            },
            {
              "t": 250,
              "lap": 3,
              "by": "d_antsaws",
              "on": "d_kiwi",
              "kind": "pass",
              "x": 139,
              "z": -314,
              "f": 0.513
            }
          ]
        }
      ],
      "drivers": [
        {
          "id": "d_antsaws",
          "name": "Antsaws",
          "team": "Nerv",
          "color": "#9333ea",
          "number": "27",
          "carImage": "assets/cars/d_antsaws.webp",
          "active": true,
          "licensePoints": 5,
          "adjustments": []
        },
        {
          "id": "d_gaspar",
          "name": "Gaspar",
          "team": "Mercado Libre",
          "color": "#facc15",
          "number": "9",
          "carImage": "assets/cars/d_gaspar.webp",
          "active": true,
          "licensePoints": 5,
          "adjustments": []
        },
        {
          "id": "d_marke",
          "name": "MarKE",
          "team": "El Mango",
          "color": "#d97706",
          "number": "35",
          "carImage": "assets/cars/d_marke.webp",
          "active": true,
          "licensePoints": 5,
          "adjustments": []
        },
        {
          "id": "d_kiwi",
          "name": "Kiwi",
          "team": "McLaren",
          "color": "#2563eb",
          "number": "25",
          "carImage": "assets/cars/d_kiwi.webp",
          "active": true,
          "licensePoints": 5,
          "adjustments": []
        },
        {
          "id": "d_nauta",
          "name": "Nauta",
          "team": "GPT",
          "color": "#dc2626",
          "number": "67",
          "carImage": "assets/cars/d_nauta.webp",
          "active": true,
          "licensePoints": 5,
          "adjustments": []
        },
        {
          "id": "d_bagna",
          "name": "Bagna",
          "team": "Mercedes",
          "color": "#6b7280",
          "number": "144",
          "carImage": "assets/cars/d_bagna.webp",
          "active": true,
          "licensePoints": 5,
          "adjustments": []
        },
        {
          "id": "d_peluca",
          "name": "Peluca",
          "team": "Privado",
          "color": "#10b981",
          "number": "03",
          "carImage": "assets/cars/d_peluca.webp",
          "active": true,
          "licensePoints": 5,
          "adjustments": []
        },
        {
          "id": "d_julian_gimenez",
          "name": "Julian Gimenez",
          "team": "JM Motorsport",
          "color": "#b5a21e",
          "number": "84",
          "active": true,
          "licensePoints": 5,
          "adjustments": []
        }
      ],
      "id": "season_s1",
      "season": "s1",
      "archivedAt": "2026-12-18"
    }
  ],
  "rules": {
    "text": "",
    "fastestLapBonus": true,
    "poleBonus": true,
    "dnfMinLapsPct": 0.5,
    "finishBonus": true,
    "comebackBonus": true,
    "cleanBonus": true,
    "cleanMaxPoints": 3,
    "incidentLimit": 12,
    "racesPerRound": 2,
    "race2": {
      "pointsSystem": null,
      "fastestLapBonus": true,
      "reverseGrid": "all"
    }
  },
  "trackMaps": {},
  "generatedAt": "2026-12-24T22:39:26.949Z"
};
