/**
 * Configuración global y datos de demostración.
 * Para cambiar el PIN por defecto: generá el hash con App.sha256('tuPin') en la consola
 * del navegador y pegalo en DEFAULT_PIN_HASH (o cambialo desde Admin > Torneo).
 */
(function (App) {
    'use strict';

    const config = {
        APP_VERSION: '2.0.0',
        SCHEMA_VERSION: 2,

        // Claves de almacenamiento (se mantiene la clave original para no perder datos viejos)
        STORAGE_KEY: 'villa_elite_championship_2026_v1',
        DRAFT_KEY: 'villa_elite_official_draft_v1',
        SETTINGS_KEY: 'villa_elite_settings_v1',
        SESSION_KEY: 'villa_elite_admin_session',
        RACE_FORM_KEY: 'villa_elite_race_form_draft',

        // SHA-256 de '1234'. No se muestra en ningún lado de la interfaz.
        DEFAULT_PIN_HASH: '14489024d7d6561839e128c811774b69288993c34d4082d2388a779accb586c5',
        // Admins con nombre (el nombre queda en el registro de cambios). PIN guardado como sha256.
        ADMINS: [
            { name: 'MarKE', pinHash: '14489024d7d6561839e128c811774b69288993c34d4082d2388a779accb586c5' },
            { name: 'Brian', pinHash: 'b46d520961c06e7460fd256b5c28664e2a3b64e3617fd88f1fd4e262894039ed' }
        ],
        // PIN del comisario (sha256): solo ve los incidentes y propone sanciones
        STEWARD_PIN_HASH: '03c2a994769ff0874689aaccf98d08af6dbdc6811ce0091760a2fdd43e1e6c55',

        // Repositorio donde vive el sitio (para los botones "Editar en GitHub")
        GITHUB_REPO: 'marcos35782/villa-elite',   // código privado; la página se publica en tabla_puntos
        GITHUB_BRANCH: 'main',
        // Dirección pública del sitio (para detectar cuándo terminó de publicarse un cambio)
        SITE_URL: 'https://marcos35782.github.io/tabla_puntos/',
        // Servidor de registro de pilotos (Cloudflare Worker, worker/registro.js). Vacío = sin registro.
        REGISTER_URL: 'https://villa-elite-registro.marcos-esteba.workers.dev',
        GITHUB_TOKEN_KEY: 'villa_elite_github_token',
        PUBLISH_KEY: 'villa_elite_publish_pending',
        ME_KEY: 'villa_elite_me',
        // Sponsor que aparece debajo de la tabla (null para sacarlo)
        SPONSOR: {
            name: 'El Mango',
            tagline: 'Tus gastos e ingresos, en orden',
            cta: 'Probala',
            url: 'https://play.google.com/store/apps/details?id=com.elmango.app',
            logo: 'assets/sponsors/el-mango.webp'
        },

        LICENSE_MAX: 5,
        FASTEST_LAP_TOP_N: 10,
        BONUS_POINT_VALUE: 1,

        POINTS_PRESETS: [
            { id: 'f1', label: 'F1 (Top 10)', points: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1] },
            { id: 'sprint', label: 'Sprint (Top 8)', points: [8, 7, 6, 5, 4, 3, 2, 1] },
            { id: 'motogp', label: 'MotoGP (Top 15)', points: [25, 20, 16, 13, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] },
            { id: 'f1_2003', label: 'F1 2003-09 (Top 8)', points: [10, 8, 6, 5, 4, 3, 2, 1] }
        ],

        TEAM_COLOR_PRESETS: ['#e10600', '#ff8000', '#facc15', '#22c55e', '#06b6d4', '#2563eb', '#9333ea', '#ec4899', '#6b7280', '#f5f5f5'],

        TABS: [
            { id: 'standings', hash: 'clasificacion', label: 'Clasificación' },
            { id: 'grid', hash: 'parrilla', label: 'Parrilla' },
            { id: 'history', hash: 'carreras', label: 'Carreras' },
            { id: 'chart', hash: 'evolucion', label: 'Evolución' },
            { id: 'stats', hash: 'estadisticas', label: 'Estadísticas' },
            { id: 'seasons', hash: 'temporadas', label: 'Salón de la Fama' },
            { id: 'rules', hash: 'reglamento', label: 'Reglamento' }
        ]
    };

    const drv = (id, name, team, color, number) => ({
        id, name, team, color, number, active: true, licensePoints: 5, adjustments: []
    });

    config.DEFAULT_STATE = {
        schemaVersion: config.SCHEMA_VERSION,
        title: 'CAMPEONATO DE VILLA ELITE - TEMPORADA 2026',
        pointsSystem: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
        drivers: [
            drv('d_antsaws', 'Antsaws', 'Nerv', '#9333ea', 1),
            drv('d_gaspar', 'Gaspar', 'Mercado Libre', '#facc15', 7),
            drv('d_marke', 'MarKE', 'El Mango', '#d97706', 22),
            drv('d_kiwi', 'Kiwi', 'McLaren', '#2563eb', 4),
            drv('d_nauta', 'Nauta', 'GPT', '#dc2626', 33),
            drv('d_bagna', 'Bagna', 'Mercedes', '#6b7280', 63)
        ],
        races: [
            {
                id: 'r_road_america', round: 1, circuit: 'GP ROAD AMERICA', date: '2026-12-01',
                fastestLapDriverId: 'd_antsaws', poleDriverId: 'd_antsaws', flBonus: true, poleBonus: true,
                results: [
                    { driverId: 'd_antsaws', position: 1, dnf: false },
                    { driverId: 'd_gaspar', position: 2, dnf: false },
                    { driverId: 'd_kiwi', position: 3, dnf: false },
                    { driverId: 'd_marke', position: 4, dnf: false },
                    { driverId: 'd_nauta', position: 5, dnf: false }
                ]
            },
            {
                id: 'r_magione', round: 2, circuit: 'GP DE MAGIONE', date: '2026-12-01',
                fastestLapDriverId: 'd_marke', poleDriverId: 'd_antsaws', flBonus: true, poleBonus: true,
                results: [
                    { driverId: 'd_gaspar', position: 1, dnf: false },
                    { driverId: 'd_antsaws', position: 2, dnf: false },
                    { driverId: 'd_marke', position: 3, dnf: false },
                    { driverId: 'd_kiwi', position: 4, dnf: false },
                    { driverId: 'd_nauta', position: 5, dnf: false }
                ]
            }
        ],
        pastSeasons: []
    };

    App.config = config;
})(window.App = window.App || {});
