// Plugin de choques para el servidor de Assetto Corsa (Campeonato de Villa Elite).
//
// Escucha los avisos en vivo del servidor (protocolo UDP de plugins) y guarda cada
// choque con la hora exacta, para que la página sepa en qué vuelta fue.
// Al terminar cada sesión deja un archivo <resultado>_CHOQUES.json en la carpeta "choques",
// con el mismo nombre que el JSON de resultados del servidor (ej: 2026_12_20_22_15_RACE_CHOQUES.json).
//
// Se puede usar solo (UDP_PLUGIN_ADDRESS=127.0.0.1:12100 en server_cfg.ini) o detrás
// de otro plugin que reenvíe los datos (Kissmyrank: "udp_relay_to": ["127.0.0.1:12100"]).
package main

import (
	"bufio"
	"encoding/binary"
	"encoding/json"
	"flag"
	"fmt"
	"math"
	"net"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
	"unicode/utf8"
)

const version = "1.0"

// Tipos de mensaje del protocolo de plugins de Assetto Corsa (ac_server_protocol.h)
const (
	acspNewSession      = 50
	acspNewConnection   = 51
	acspConnectionClose = 52
	acspCarUpdate       = 53
	acspCarInfo         = 54
	acspEndSession      = 55
	acspVersion         = 56
	acspChat            = 57
	acspClientLoaded    = 58
	acspSessionInfo     = 59
	acspError           = 60
	acspLapCompleted    = 73
	acspClientEvent     = 130
	ceCollisionWithCar  = 10
	ceCollisionWithEnv  = 11
)

// ---------------------------------------------------------------- lectura de paquetes

type reader struct {
	b   []byte
	pos int
	bad bool
}

func (r *reader) need(n int) bool {
	if r.bad || r.pos+n > len(r.b) {
		r.bad = true
		return false
	}
	return true
}
func (r *reader) u8() int {
	if !r.need(1) {
		return 0
	}
	v := r.b[r.pos]
	r.pos++
	return int(v)
}
func (r *reader) u16() int {
	if !r.need(2) {
		return 0
	}
	v := binary.LittleEndian.Uint16(r.b[r.pos:])
	r.pos += 2
	return int(v)
}
func (r *reader) i32() int64 {
	if !r.need(4) {
		return 0
	}
	v := int32(binary.LittleEndian.Uint32(r.b[r.pos:]))
	r.pos += 4
	return int64(v)
}
func (r *reader) u32() int64 {
	if !r.need(4) {
		return 0
	}
	v := binary.LittleEndian.Uint32(r.b[r.pos:])
	r.pos += 4
	return int64(v)
}
func (r *reader) f32() float64 {
	if !r.need(4) {
		return 0
	}
	v := math.Float32frombits(binary.LittleEndian.Uint32(r.b[r.pos:]))
	r.pos += 4
	return float64(v)
}
func (r *reader) vec() [3]float64 { return [3]float64{r.f32(), r.f32(), r.f32()} }

// string: 1 byte de largo + bytes
func (r *reader) str() string {
	n := r.u8()
	if !r.need(n) {
		return ""
	}
	s := string(r.b[r.pos : r.pos+n])
	r.pos += n
	if !utf8.ValidString(s) {
		s = strings.ToValidUTF8(s, "?")
	}
	return s
}

// stringW: 1 byte de largo + 4 bytes por caracter (UTF-32)
func (r *reader) strW() string {
	n := r.u8()
	if !r.need(n * 4) {
		return ""
	}
	var sb strings.Builder
	for i := 0; i < n; i++ {
		c := rune(binary.LittleEndian.Uint32(r.b[r.pos+i*4:]))
		if c != 0 {
			sb.WriteRune(c)
		}
	}
	r.pos += n * 4
	return sb.String()
}

// ---------------------------------------------------------------- datos que se guardan

type Driver struct {
	CarID int    `json:"carId"`
	Name  string `json:"name"`
	Guid  string `json:"guid"`
	Model string `json:"model,omitempty"`
}

type Collision struct {
	Type       string     `json:"type"` // "car" o "env"
	CarID      int        `json:"carId"`
	OtherCarID *int       `json:"otherCarId,omitempty"`
	Speed      float64    `json:"speed"`
	Pos        [3]float64 `json:"pos"`
	Ms         int64      `json:"ms"`  // ms desde que arrancó la sesión (según el plugin)
	Lap        int        `json:"lap"` // vuelta que estaba dando el auto
	OtherLap   *int       `json:"otherLap,omitempty"`
	Spline     *float64   `json:"spline,omitempty"` // lugar en la vuelta (0 a 1), si el servidor manda posiciones
	When       string     `json:"when"`
}

type Lap struct {
	CarID   int    `json:"carId"`
	Lap     int    `json:"lap"`
	LapTime int64  `json:"lapTime"`
	Cuts    int    `json:"cuts"`
	Ms      int64  `json:"ms"`
	When    string `json:"when"`
}

type Session struct {
	Plugin      string             `json:"plugin"`
	Track       string             `json:"track"`
	TrackConfig string             `json:"trackConfig"`
	Name        string             `json:"name"`
	Type        string             `json:"type"`
	StartedAt   string             `json:"startedAt"`
	EndedAt     string             `json:"endedAt,omitempty"`
	ResultsFile string             `json:"resultsFile,omitempty"`
	Drivers     map[string]*Driver `json:"drivers"`
	Collisions  []Collision        `json:"collisions"`
	Laps        []Lap              `json:"laps"`

	start  time.Time
	laps   map[int]int
	spline map[int]float64
}

func sessionType(t int) string {
	switch t {
	case 1:
		return "PRACTICE"
	case 2:
		return "QUALIFY"
	case 3:
		return "RACE"
	}
	return fmt.Sprintf("TIPO_%d", t)
}

// ---------------------------------------------------------------- estado del plugin

type plugin struct {
	mu      sync.Mutex
	outDir  string
	sess    *Session
	drivers map[int]*Driver // se mantienen entre sesiones
	relay   *net.UDPConn
	verbose bool
}

func (p *plugin) now() int64 {
	if p.sess == nil {
		return 0
	}
	return time.Since(p.sess.start).Milliseconds()
}

func (p *plugin) name(id int) string {
	if d, ok := p.drivers[id]; ok && d.Name != "" {
		return d.Name
	}
	return fmt.Sprintf("auto %d", id)
}

func logf(format string, a ...any) {
	fmt.Printf("%s  %s\n", time.Now().Format("15:04:05"), fmt.Sprintf(format, a...))
}

func (p *plugin) newSession(track, config, name string, typ int, elapsedMs int64) {
	p.closeSession("")
	start := time.Now()
	if elapsedMs > 0 && elapsedMs < 6*3600*1000 {
		start = start.Add(-time.Duration(elapsedMs) * time.Millisecond)
	}
	p.sess = &Session{
		Plugin: "choques " + version, Track: track, TrackConfig: config, Name: name, Type: sessionType(typ),
		StartedAt: start.Format(time.RFC3339), Drivers: map[string]*Driver{}, Collisions: []Collision{}, Laps: []Lap{},
		start: start, laps: map[int]int{}, spline: map[int]float64{},
	}
	for id, d := range p.drivers {
		p.sess.Drivers[fmt.Sprint(id)] = d
	}
	logf("[SESION] Nueva: %s en %s%s", p.sess.Type, track, map[bool]string{true: " (" + config + ")", false: ""}[config != ""])
	p.save()
}

var resultsRe = regexp.MustCompile(`(\d{4}_\d{1,2}_\d{1,2}_\d{1,2}_\d{1,2}_[A-Z]+)\.json$`)

func (p *plugin) fileName() string {
	s := p.sess
	if m := resultsRe.FindStringSubmatch(strings.ReplaceAll(s.ResultsFile, "\\", "/")); m != nil {
		return m[1] + "_CHOQUES.json"
	}
	st := s.start
	return fmt.Sprintf("%d_%d_%d_%d_%d_%s_CHOQUES.json", st.Year(), int(st.Month()), st.Day(), st.Hour(), st.Minute(), s.Type)
}

func (p *plugin) save() {
	if p.sess == nil {
		return
	}
	data, _ := json.MarshalIndent(p.sess, "", "  ")
	tmp := filepath.Join(p.outDir, "en_curso.json")
	_ = os.WriteFile(tmp, data, 0o644)
}

func (p *plugin) closeSession(resultsFile string) {
	s := p.sess
	if s == nil {
		return
	}
	if resultsFile != "" {
		s.ResultsFile = resultsFile
	}
	s.EndedAt = time.Now().Format(time.RFC3339)
	data, _ := json.MarshalIndent(s, "", "  ")
	// Las sesiones sin nada (ej: una práctica vacía) no se guardan
	if len(s.Collisions) > 0 || len(s.Laps) > 0 {
		name := p.fileName()
		_ = os.WriteFile(filepath.Join(p.outDir, name), data, 0o644)
		logf("[GUARDADO] choques\\%s (%d choques, %d vueltas). Subilo junto con los resultados de la fecha.", name, len(s.Collisions), len(s.Laps))
	}
	_ = os.Remove(filepath.Join(p.outDir, "en_curso.json"))
	p.sess = nil
}

func (p *plugin) ensureSession() {
	if p.sess == nil {
		// El plugin arrancó con la sesión ya empezada: se toma desde ahora
		p.newSession("", "", "", 0, 0)
		logf("   (el plugin se abrió con la sesión empezada: la hora cuenta desde ahora)")
	}
}

func (p *plugin) handle(pkt []byte) {
	if len(pkt) == 0 {
		return
	}
	r := &reader{b: pkt, pos: 1}
	p.mu.Lock()
	defer p.mu.Unlock()
	switch int(pkt[0]) {
	case acspNewSession, acspSessionInfo:
		r.u8() // versión del protocolo
		sessIdx := r.u8()
		curIdx := r.u8()
		r.u8() // cantidad de sesiones
		r.strW()
		track := r.str()
		config := r.str()
		name := r.str()
		typ := r.u8()
		r.u16()
		r.u16()
		r.u16()
		r.u8()
		r.u8()
		r.str()
		elapsed := r.i32()
		if r.bad {
			return
		}
		if int(pkt[0]) == acspNewSession || p.sess == nil {
			p.newSession(track, config, name, typ, elapsed)
		} else if sessIdx == curIdx {
			// Respuesta a un pedido de datos de la sesión actual: completa lo que falte
			p.sess.Track, p.sess.TrackConfig, p.sess.Name, p.sess.Type = track, config, name, sessionType(typ)
		}
	case acspEndSession:
		f := r.strW()
		logf("[SESION] Terminó (%s)", f)
		p.closeSession(f)
	case acspNewConnection, acspConnectionClose:
		name := r.strW()
		guid := r.strW()
		id := r.u8()
		model := r.str()
		if r.bad {
			return
		}
		if int(pkt[0]) == acspNewConnection {
			d := &Driver{CarID: id, Name: name, Guid: guid, Model: model}
			p.drivers[id] = d
			if p.sess != nil {
				p.sess.Drivers[fmt.Sprint(id)] = d
			}
			logf("[PILOTO] Entró %s (auto %d)", name, id)
		}
	case acspCarInfo:
		id := r.u8()
		connected := r.u8()
		model := r.strW()
		r.strW()
		name := r.strW()
		r.strW()
		guid := r.strW()
		if r.bad || connected == 0 {
			return
		}
		d := &Driver{CarID: id, Name: name, Guid: guid, Model: model}
		p.drivers[id] = d
		if p.sess != nil {
			p.sess.Drivers[fmt.Sprint(id)] = d
		}
	case acspCarUpdate:
		id := r.u8()
		r.vec()
		r.vec()
		r.u8()
		r.u16()
		spline := r.f32()
		if !r.bad && p.sess != nil {
			p.sess.spline[id] = spline
		}
	case acspLapCompleted:
		id := r.u8()
		lapTime := r.u32()
		cuts := r.u8()
		if r.bad {
			return
		}
		p.ensureSession()
		s := p.sess
		s.laps[id]++
		s.Laps = append(s.Laps, Lap{CarID: id, Lap: s.laps[id], LapTime: lapTime, Cuts: cuts, Ms: p.now(), When: time.Now().Format("15:04:05.000")})
		if p.verbose {
			logf("[VUELTA] %s terminó la vuelta %d (%s)", p.name(id), s.laps[id], lapStr(lapTime))
		}
		p.save()
	case acspClientEvent:
		ev := r.u8()
		id := r.u8()
		var other *int
		if ev == ceCollisionWithCar {
			o := r.u8()
			other = &o
		} else if ev != ceCollisionWithEnv {
			return
		}
		speed := r.f32()
		pos := r.vec()
		if r.bad {
			return
		}
		p.ensureSession()
		s := p.sess
		for i := range pos {
			pos[i] = math.Round(pos[i]*100) / 100
		}
		c := Collision{Type: "env", CarID: id, OtherCarID: other, Speed: math.Round(speed*100) / 100, Pos: pos,
			Ms: p.now(), Lap: s.laps[id] + 1, When: time.Now().Format("15:04:05.000")}
		if other != nil {
			c.Type = "car"
			ol := s.laps[*other] + 1
			c.OtherLap = &ol
		}
		if sp, ok := s.spline[id]; ok {
			v := math.Round(sp*10000) / 10000
			c.Spline = &v
		}
		s.Collisions = append(s.Collisions, c)
		if other != nil {
			logf("[CHOQUE] %s tocó a %s · %.0f km/h · vuelta %d", p.name(id), p.name(*other), speed, c.Lap)
		} else {
			logf("[MURO]   %s contra el muro · %.0f km/h · vuelta %d", p.name(id), speed, c.Lap)
		}
		p.save()
	case acspVersion:
		logf("Conectado con el servidor (protocolo %d).", r.u8())
	case acspError:
		logf("Aviso del servidor: %s", r.strW())
	}
}

func lapStr(ms int64) string {
	return fmt.Sprintf("%d:%06.3f", ms/60000, float64(ms%60000)/1000)
}

func main() {
	exe, _ := os.Executable()
	baseDir := filepath.Dir(exe)
	port := flag.Int("puerto", 12100, "puerto donde escucha el plugin (el de UDP_PLUGIN_ADDRESS o el de udp_relay_to)")
	out := flag.String("carpeta", filepath.Join(baseDir, "choques"), "carpeta donde se guardan los archivos")
	relay := flag.String("reenviar", "", "opcional: reenviar todo a otro plugin (ej: 127.0.0.1:12200)")
	verbose := flag.Bool("vueltas", true, "mostrar cada vuelta en pantalla")
	flag.Parse()

	if err := os.MkdirAll(*out, 0o755); err != nil {
		fmt.Println("No se pudo crear la carpeta", *out, ":", err)
		pause()
		return
	}
	conn, err := net.ListenUDP("udp", &net.UDPAddr{IP: net.IPv4(127, 0, 0, 1), Port: *port})
	if err != nil {
		fmt.Printf("No se pudo escuchar en el puerto %d: %v\n¿Ya hay otro programa usando ese puerto? (¿el plugin ya está abierto?)\n", *port, err)
		pause()
		return
	}
	p := &plugin{outDir: *out, drivers: map[int]*Driver{}, verbose: *verbose}
	if *relay != "" {
		if addr, err := net.ResolveUDPAddr("udp", *relay); err == nil {
			p.relay, _ = net.DialUDP("udp", nil, addr)
		}
	}

	fmt.Println("==============================================================")
	fmt.Println("  Plugin de choques · Campeonato de Villa Elite  (v" + version + ")")
	fmt.Println("==============================================================")
	fmt.Printf("Escuchando en 127.0.0.1:%d\n", *port)
	fmt.Printf("Los archivos se guardan en: %s\n", *out)
	fmt.Println("Dejá esta ventana abierta durante toda la carrera. Para cerrar: Ctrl+C o la X.")
	fmt.Println()

	buf := make([]byte, 4096)
	for {
		n, _, err := conn.ReadFromUDP(buf)
		if err != nil {
			continue
		}
		pkt := make([]byte, n)
		copy(pkt, buf[:n])
		if p.relay != nil {
			_, _ = p.relay.Write(pkt)
		}
		p.handle(pkt)
	}
}

func pause() {
	fmt.Println("\nApretá Enter para cerrar.")
	bufio.NewReader(os.Stdin).ReadString('\n')
}
