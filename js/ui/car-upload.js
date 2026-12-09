/**
 * Subir / quitar la foto del auto de un piloto desde el panel.
 * 1. Se elige una imagen (ideal: captura del showroom de Assetto Corsa).
 * 2. Se recorta el fondo automáticamente y se muestra la vista previa con el piloto al lado.
 * 3. Al guardar:
 *    - Datos del repo + GitHub conectado: un commit con la imagen y config/drivers.json.
 *    - Modo local: queda guardada en este navegador.
 */
(function (App) {
    'use strict';

    const { escapeHTML } = App.utils;
    const ui = App.ui;
    let pending = null; // { driverId, file, result, cut }

    function driverById(id) {
        return App.store.state.drivers.find(d => d.id === id);
    }

    async function process() {
        const res = await App.cutout.processFile(pending.file, { removeBackground: pending.cut });
        if (pending.result) URL.revokeObjectURL(pending.result.url);
        pending.result = res;
    }

    function previewBody() {
        const d = driverById(pending.driverId);
        const r = pending.result;
        const lowCar = pending.cut && r.carFraction < 0.03;
        const preview = App.views.garage.garageCardHTML({ ...d, carImage: r.url }, { size: 'lg' });
        return `
        <div class="space-y-4">
            ${preview}
            <label class="toggle-line"><input type="checkbox" data-change="car-cut" ${pending.cut ? 'checked' : ''}> <span>Recortar el fondo automáticamente (capturas del showroom con fondo negro)</span></label>
            ${lowCar ? '<div class="banner banner-amber text-xs">No se encontró bien el auto. Si la foto no tiene fondo negro, desactivá el recorte.</div>' : ''}
            <p class="text-[11px] text-gray-500">${r.width}×${r.height} px • ${(r.blob.size / 1024).toFixed(0)} KB</p>
            <div class="flex gap-3">
                <button type="button" data-action="modal-close" data-id="car-upload" class="btn btn-ghost flex-1">Cancelar</button>
                <button type="button" data-action="car-save" class="btn btn-primary flex-1">Guardar foto</button>
            </div>
        </div>`;
    }

    function openPreview() {
        const d = driverById(pending.driverId);
        ui.openModal({
            id: 'car-upload',
            title: `Auto de ${d.name}`,
            size: 'lg',
            accent: 'bg-sky-500',
            onClose: () => { if (pending && pending.result && !pending.saved) URL.revokeObjectURL(pending.result.url); pending = null; },
            body: previewBody()
        });
    }

    function refreshPreview() {
        const body = document.querySelector('[data-modal="car-upload"] .modal-body');
        if (body) body.innerHTML = previewBody();
    }

    ui.onChange('car-file', async el => {
        const file = el.files && el.files[0];
        const driverId = el.dataset.id;
        el.value = '';
        if (!file) return;
        if (!/^image\//.test(file.type)) return ui.toast('Elegí una imagen (JPG, PNG o WebP).', 'error');
        pending = { driverId, file, result: null, cut: true };
        try {
            ui.toast('Procesando la foto…', 'info');
            await process();
            openPreview();
        } catch (e) {
            pending = null;
            ui.toast(e.message || 'No se pudo procesar la imagen.', 'error');
        }
    });

    ui.onChange('car-cut', async el => {
        if (!pending) return;
        pending.cut = el.checked;
        await process();
        refreshPreview();
    });

    function blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = () => resolve(String(fr.result).split(',')[1]);
            fr.onerror = () => reject(new Error('No se pudo leer la imagen.'));
            fr.readAsDataURL(blob);
        });
    }

    ui.on('car-save', async () => {
        if (!pending || !pending.result) return;
        const { driverId, result } = pending;
        const d = driverById(driverId);
        const oldPath = d.carImage && d.carImage.startsWith('assets/') ? d.carImage : null;

        if (!App.store.isPipeline) {
            // Modo local: se guarda dentro de los datos de este navegador
            const dataUrl = `data:${result.blob.type};base64,${await blobToBase64(result.blob)}`;
            if (ui.report(App.store.setCarImage(driverId, dataUrl), `Foto de ${d.name} guardada.`)) ui.closeModal('car-upload');
            return;
        }

        if (!App.ghPanel.isConnected()) {
            ui.toast('Para guardar fotos conectá GitHub en Admin → Datos.', 'error');
            return;
        }

        // Nombre nuevo cada vez: evita que el navegador muestre la foto vieja guardada en caché
        const path = `assets/cars/${driverId}-${Date.now().toString(36)}.${result.ext}`;
        const base64 = await blobToBase64(result.blob);
        pending.saved = true;
        App.views.garage.setPreview(path, result.url);
        App.store.setCarImage(driverId, path);
        ui.closeModal('car-upload');

        const commit = await App.ghPanel.commitWith(
            'Subiendo la foto del auto',
            async () => [
                { path, base64 },
                { path: 'config/drivers.json', text: App.store.exportDriversConfig() },
                ...(oldPath && oldPath !== path ? [{ path: oldPath, delete: true }] : [])
            ],
            `Foto del auto de ${d.name}`,
            `foto de ${d.name}`
        );
        if (commit) {
            App.store.markDraftCommitted();
            ui.toast(`Foto de ${d.name} guardada en GitHub.`, 'success');
        }
    });

    ui.on('car-remove', async el => {
        const d = driverById(el.dataset.id);
        if (!d) return;
        const ok = await ui.confirm({ title: 'Quitar foto', message: `¿Quitar la foto del auto de ${d.name}?`, confirmText: 'Quitar' });
        if (!ok) return;
        const oldPath = d.carImage && d.carImage.startsWith('assets/') ? d.carImage : null;

        if (!App.store.isPipeline) {
            ui.report(App.store.setCarImage(d.id, null), 'Foto quitada.', 'info');
            return;
        }
        if (!App.ghPanel.isConnected()) return ui.toast('Para cambiar fotos conectá GitHub en Admin → Datos.', 'error');
        App.store.setCarImage(d.id, null);
        const commit = await App.ghPanel.commitWith(
            'Quitando la foto',
            async () => [
                { path: 'config/drivers.json', text: App.store.exportDriversConfig() },
                ...(oldPath ? [{ path: oldPath, delete: true }] : [])
            ],
            `Quitar foto del auto de ${d.name}`,
            `foto de ${d.name}`
        );
        if (commit) App.store.markDraftCommitted();
    });

    App.views = App.views || {};
    App.views.carUpload = {};
})(window.App = window.App || {});
