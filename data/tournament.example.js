// EJEMPLO de archivo de datos oficiales.
// No lo renombres a mano: desde Admin > Datos usá "Descargar tournament.js",
// que genera este archivo con tus datos reales. Después subilo como data/tournament.js.
//
// Si data/tournament.js existe, la página muestra esos datos a todos los visitantes.
// Si no existe, cada navegador usa su propio almacenamiento local.

window.TOURNAMENT_DATA = {
  "schemaVersion": 2,
  "generatedAt": "2026-12-09T12:00:00.000Z",
  "title": "CAMPEONATO DE EJEMPLO - TEMPORADA 1",
  "pointsSystem": [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
  "drivers": [
    { "id": "d_a", "name": "Piloto A", "team": "Equipo Rojo", "color": "#e10600", "number": 1, "active": true, "licensePoints": 5, "adjustments": [] },
    { "id": "d_b", "name": "Piloto B", "team": "Equipo Azul", "color": "#2563eb", "number": 2, "active": true, "licensePoints": 5, "adjustments": [] }
  ],
  "races": [
    {
      "id": "r_1", "round": 1, "circuit": "GP DE EJEMPLO", "date": "2026-12-01",
      "fastestLapDriverId": "d_b", "poleDriverId": "d_a", "flBonus": true, "poleBonus": true,
      "results": [
        { "driverId": "d_a", "position": 1, "dnf": false },
        { "driverId": "d_b", "position": 2, "dnf": false }
      ]
    }
  ],
  "pastSeasons": []
};
