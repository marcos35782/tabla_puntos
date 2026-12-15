# Plugin de choques

Plugin UDP para el servidor de Assetto Corsa (`acServer`). Escucha `ACSP_CLIENT_EVENT` (choques) y
`ACSP_LAP_COMPLETED` (vueltas) y, al terminar cada sesión (`ACSP_END_SESSION`), guarda
`choques/<resultado>_CHOQUES.json`. Ese archivo se sube junto al `*_RACE.json` de la fecha y
`scripts/lib/ac-parser.js` (`exactTimes`) lo usa para la vuelta y el minuto exactos de cada incidente.

- Instrucciones para quien hostea: `LEEME.txt`.
- Compilar para Windows: `GOOS=windows GOARCH=amd64 go build -ldflags "-s -w" -o choques.exe .`
- Opciones: `-puerto 12100`, `-carpeta <ruta>`, `-reenviar host:puerto` (encadenar otro plugin), `-vueltas=false`.
- Funciona detrás de Kissmyrank (`"udp_relay_to": ["127.0.0.1:12100"]`) o solo (`UDP_PLUGIN_ADDRESS=127.0.0.1:12100`).
- No le manda nada al servidor: solo escucha.
