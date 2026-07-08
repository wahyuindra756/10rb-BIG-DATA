function translateRegion(region) {
    if (!region) return '-';
    switch (region.toString().toLowerCase()) {
        case 'east': return 'Timur';
        case 'west': return 'Barat';
        case 'north': return 'Utara';
        case 'south': return 'Selatan';
        default: return region;
    }
}

function normalizeData(data) {
    return data.map(item => ({
        ...item,
        Region: translateRegion(item.Region)
    }));
}

function estimateRenderTime(rows) {
    const estimatedMs = Math.max(120, Math.round(rows * 0.04));
    return estimatedMs;
}

async function loadData() {
    try {
        setStatus('Memuat data…', 'var(--primary)');
        const response = await fetch('data_10rb.json');

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        const normalized = normalizeData(data);
        const estimate = estimateRenderTime(normalized.length);
        setStatus(`Estimasi render: ~${estimate.toLocaleString('id-ID')} ms. Menyiapkan tampilan...`, 'var(--primary)');

        const t0 = performance.now();
        setDataAndRender(normalized);
        requestAnimationFrame(() => {
            setTimeout(() => {
                const t1 = performance.now();
                const actual = (t1 - t0).toFixed(2);
                setStatus(`⚡ Data berhasil dirender dalam ${actual} ms`, 'var(--success)');
            }, 0);
        });
    } catch (error) {
        console.error('Gagal memuat data:', error);
        setStatus('Gagal memuat data. Pastikan file JSON tersedia dan server lokal aktif.', 'var(--danger)');
    }
}

const tombolMulai = document.getElementById('btn-mulai');

tombolMulai.addEventListener('click', () => {
    tombolMulai.disabled = true;
    tombolMulai.textContent = 'Memuat...';
    loadData().finally(() => {
        tombolMulai.disabled = false;
        tombolMulai.textContent = 'Muat Data 10.000 Order';
    });
});