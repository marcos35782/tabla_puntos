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
  "pastSeasons": [],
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
  "generatedAt": "2026-12-19T02:19:47.319Z"
};
