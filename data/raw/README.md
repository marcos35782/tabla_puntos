# Resultados crudos de Assetto Corsa (`data/raw/`)

Guardá acá los archivos `.json` de resultados tal cual salen de Assetto Corsa (Servidor Dedicado o Content Manager).

## Convención sugerida de nombres
Usar un prefijo numérico por fecha/ronda para mantener el orden cronológico:

- `r01_monza_qualy.json`
- `r01_monza_race.json`
- `r02_spa_qualy.json`
- `r02_spa_race.json`

> **Nota:** No edites manualmente estos archivos. Si hay sanciones o correcciones, las vamos a manejar aparte para no perder los datos originales de pista.

## Fechas sin archivos del juego (cargadas a mano)
Si se perdieron los archivos de una fecha, se puede crear la carpeta del circuito con un `resultados.json`:

```json
{
  "date": "2026-12-03", "time": "01:30",
  "trackId": "okayama", "circuit": "GP de Okayama",
  "poleDriverId": "d_antsaws", "fastestLapDriverId": "d_bagna",
  "results": [{ "driverId": "d_bagna" }, { "driverId": "d_antsaws" }, { "driverId": "d_nauta", "dnf": true }]
}
```

La fecha y hora ubican la ronda en el orden cronológico. Suma puntos (posiciones, pole y vuelta rápida) pero no tiene tiempos, así que no cuenta para las cartas ni para el piloto de la fecha, y no se anuncia en Discord.
