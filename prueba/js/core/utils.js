/**
 * Utilidades puras (sin DOM ni estado).
 */
(function (App) {
    'use strict';

    const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' };

    function escapeHTML(value) {
        if (value === null || value === undefined) return '';
        return String(value).replace(/[&<>'"]/g, ch => HTML_ESCAPES[ch]);
    }

    /** Devuelve un color hex válido o el de respaldo (evita inyectar CSS). */
    function safeColor(value, fallback = '#e10600') {
        return typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim())
            ? value.trim()
            : fallback;
    }

    function hexToRgba(hex, alpha = 1) {
        let h = safeColor(hex).slice(1);
        if (h.length === 3) h = h.split('').map(c => c + c).join('');
        const n = parseInt(h, 16);
        return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
    }

    /** Texto negro o blanco según la luminancia del fondo. */
    function contrastText(hex) {
        let h = safeColor(hex).slice(1);
        if (h.length === 3) h = h.split('').map(c => c + c).join('');
        const n = parseInt(h, 16);
        // Luminancia de WCAG: se elige el que MÁS contrasta con el fondo (blanco sobre naranja o verde no se leía)
        const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        const lum = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
        const LUM_DARK = 0.004; // #0b0d12
        return (lum + 0.05) / (LUM_DARK + 0.05) > 1.05 / (lum + 0.05) ? '#0b0d12' : '#ffffff';
    }

    function uid(prefix = 'id') {
        const rnd = Math.random().toString(36).slice(2, 7);
        return `${prefix}_${Date.now().toString(36)}${rnd}`;
    }

    function clone(obj) {
        return typeof structuredClone === 'function' ? structuredClone(obj) : JSON.parse(JSON.stringify(obj));
    }

    function clamp(n, min, max) {
        return Math.min(max, Math.max(min, n));
    }

    /** Fecha local de hoy en formato YYYY-MM-DD (sin corrimiento por zona horaria). */
    function todayISO() {
        const d = new Date();
        const pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    /** '2026-12-01' -> '1 dic 2026'. Parsea a mano para no correr el día por UTC. */
    function formatDate(iso) {
        if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return 'Fecha a definir';
        const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
        const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
        return `${d} ${months[m - 1]} ${y}`;
    }

    function formatDateTime(isoString) {
        if (!isoString) return '-';
        const d = new Date(isoString);
        return isNaN(d) ? '-' : d.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
    }

    /** 'GP DE MAGIONE' -> 'MAGIONE' (para etiquetas cortas). */
    function shortCircuit(name) {
        return String(name || '').replace(/^\s*(gran premio|gp)\s+(de\s+|del\s+)?/i, '').trim() || String(name || '');
    }

    /** 158018 (ms) -> '2:38.018' */
    function formatLapTime(ms) {
        const n = Number(ms);
        if (!n || n <= 0 || n >= 999999999) return '';
        const min = Math.floor(n / 60000);
        const sec = Math.floor((n % 60000) / 1000);
        return `${min}:${String(sec).padStart(2, '0')}.${String(n % 1000).padStart(3, '0')}`;
    }

    function plural(n, singular, pluralForm) {
        return `${n} ${n === 1 ? singular : (pluralForm || singular + 's')}`;
    }

    function signed(n) {
        return n > 0 ? `+${n}` : String(n);
    }

    function sum(arr, fn = x => x) {
        return arr.reduce((acc, item) => acc + (Number(fn(item)) || 0), 0);
    }

    function debounce(fn, ms = 250) {
        let t;
        return (...args) => {
            clearTimeout(t);
            t = setTimeout(() => fn(...args), ms);
        };
    }

    /** Descarga un texto como archivo. */
    function downloadText(filename, text, mime = 'application/json') {
        const blob = new Blob([text], { type: `${mime};charset=utf-8` });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    App.utils = {
        escapeHTML, safeColor, hexToRgba, contrastText, uid, clone, clamp,
        todayISO, formatDate, formatDateTime, formatLapTime, shortCircuit, plural, signed, sum,
        debounce, downloadText
    };
})(window.App = window.App || {});
