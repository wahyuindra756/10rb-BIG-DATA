const MAX_PREVIEW_ROWS = 100;
let originalData = [];
let filteredData = [];

function formatCurrency(value) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 2
    }).format(value);
}

function setStatus(text, color = 'var(--text)') {
    const statusText = document.getElementById('status-text');
    statusText.textContent = text;
    statusText.style.color = color;
}

function buildSummaryCards(stats) {
    const container = document.getElementById('summary-cards');
    container.innerHTML = `
        <article class="summary-card">
            <span class="summary-card__label">Total Order</span>
            <p class="summary-card__value">${stats.totalOrders.toLocaleString('id-ID')}</p>
        </article>
        <article class="summary-card">
            <span class="summary-card__label">Total Penjualan</span>
            <p class="summary-card__value">${formatCurrency(stats.totalSales)}</p>
        </article>
        <article class="summary-card">
            <span class="summary-card__label">Total Profit</span>
            <p class="summary-card__value">${formatCurrency(stats.totalProfit)}</p>
        </article>
        <article class="summary-card">
            <span class="summary-card__label">Wilayah Tersedia</span>
            <p class="summary-card__value">${stats.regions.join(', ')}</p>
        </article>
    `;
}

function getTopCategory(data) {
    const totals = data.reduce((map, item) => {
        const category = item.Category || 'Lainnya';
        map[category] = (map[category] || 0) + (item.Sales || 0);
        return map;
    }, {});

    return Object.entries(totals)
        .sort((a, b) => b[1] - a[1])
        .map(([category]) => category)[0] || 'Lainnya';
}

function createTitleText(stats, topCategory) {
    return `Dashboard Penjualan ${stats.totalOrders.toLocaleString('id-ID')} Order · ${topCategory} Terlaris · ${stats.regions.length} Wilayah`;
}

function updatePageMetadata(stats, topCategory) {
    document.title = createTitleText(stats, topCategory);
    const heading = document.querySelector('header.hero h1');
    if (heading) {
        heading.textContent = `Analisis ${stats.totalOrders.toLocaleString('id-ID')} Order Penjualan — ${topCategory}`;
    }
}

function renderTable(data) {
    const tbody = document.querySelector('#orders-table tbody');
    const visibleData = data.slice(0, MAX_PREVIEW_ROWS);

    tbody.innerHTML = visibleData.map(item => `
        <tr>
            <td>${item['Order ID'] || '-'}</td>
            <td>${item['Order Date'] || '-'}</td>
            <td>${item['Customer Name'] || '-'}</td>
            <td>${item.Region || '-'}</td>
            <td>${item.City || '-'}</td>
            <td>${item.Category || '-'}</td>
            <td>${item['Product Name'] || '-'}</td>
            <td>${item.Quantity ?? '-'}</td>
            <td>${formatCurrency(item.Sales ?? 0)}</td>
            <td>${formatCurrency(item.Profit ?? 0)}</td>
        </tr>
    `).join('');
}

function populateFilters(data) {
    const regionSelect = document.getElementById('region-select');
    const regions = Array.from(new Set(data.map(item => item.Region).filter(Boolean))).sort();

    regionSelect.innerHTML = `<option value="">Semua wilayah</option>` +
        regions.map(region => `<option value="${region}">${region}</option>`).join('');
}

function updateOrdersCount(count) {
    const totalBadge = document.getElementById('orders-count');
    const tableBadge = document.getElementById('orders-count-table');
    const text = `${count.toLocaleString('id-ID')} hasil`;

    if (totalBadge) totalBadge.textContent = text;
    if (tableBadge) tableBadge.textContent = text;
}

function buildCandleSeries(data) {
    const monthly = {};

    data.forEach(item => {
        const date = new Date(item['Order Date']);
        if (Number.isNaN(date.getTime()) || typeof item.Sales !== 'number') return;

        const month = date.getMonth() + 1;
        const key = `${date.getFullYear()}-${String(month).padStart(2, '0')}`;
        const sales = item.Sales;

        if (!monthly[key]) {
            monthly[key] = {
                date,
                open: sales,
                high: sales,
                low: sales,
                close: sales,
                count: 1,
                total: sales
            };
        } else {
            const bucket = monthly[key];
            bucket.high = Math.max(bucket.high, sales);
            bucket.low = Math.min(bucket.low, sales);
            bucket.close = sales;
            bucket.count += 1;
            bucket.total += sales;
        }
    });

    return Object.keys(monthly)
        .sort()
        .map(key => {
            const bucket = monthly[key];
            return {
                key,
                label: `${bucket.date.toLocaleString('id-ID', { month: 'short' })} ${bucket.date.getFullYear()}`,
                open: bucket.open,
                high: bucket.high,
                low: bucket.low,
                close: bucket.close,
                average: bucket.total / bucket.count
            };
        });
}

function renderChartSummary(series) {
    if (!series.length) return;
    const period = `${series[0].label} — ${series[series.length - 1].label}`;
    const high = Math.max(...series.map(item => item.high));
    const low = Math.min(...series.map(item => item.low));

    document.getElementById('chart-period').textContent = period;
    document.getElementById('chart-high').textContent = formatCurrency(high);
    document.getElementById('chart-low').textContent = formatCurrency(low);
    document.getElementById('chart-count').textContent = `${series.length} bulan`;
}

function drawCandleChart(series) {
    const canvas = document.getElementById('candle-canvas');
    if (!canvas || !series.length) return;

    const parent = canvas.parentElement;
    const dpr = window.devicePixelRatio || 1;
    const width = parent.clientWidth;
    const height = Math.max(parent.clientHeight, 320);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padding = { top: 30, right: 24, bottom: 40, left: 48 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;

    const values = series.flatMap(item => [item.high, item.low]);
    const maxValue = Math.max(...values);
    const minValue = Math.min(...values);
    const range = maxValue - minValue || maxValue * 0.1;
    const yMin = minValue - range * 0.08;
    const yMax = maxValue + range * 0.08;

    const xStep = plotWidth / series.length;
    const candleWidth = Math.min(28, xStep * 0.45);

    const mapY = value => padding.top + plotHeight * (1 - (value - yMin) / (yMax - yMin));

    ctx.font = '12px Inter, sans-serif';
    ctx.fillStyle = '#6b7280';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    const gridLines = 4;
    for (let i = 0; i <= gridLines; i += 1) {
        const y = padding.top + (plotHeight / gridLines) * i;
        const value = yMax - ((yMax - yMin) * i) / gridLines;
        ctx.strokeStyle = 'rgba(209, 213, 219, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padding.left, y + 0.5);
        ctx.lineTo(width - padding.right, y + 0.5);
        ctx.stroke();
        ctx.fillText(formatCurrency(value), padding.left - 12, y);
    }

    ctx.fillStyle = '#000';
    ctx.font = '500 13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    series.forEach((item, index) => {
        const xCenter = padding.left + xStep * index + xStep / 2;
        const openY = mapY(item.open);
        const closeY = mapY(item.close);
        const highY = mapY(item.high);
        const lowY = mapY(item.low);
        const bodyTop = Math.min(openY, closeY);
        const bodyHeight = Math.max(Math.abs(closeY - openY), 6);
        const color = item.close >= item.open ? '#16a34a' : '#dc2626';

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xCenter, highY);
        ctx.lineTo(xCenter, lowY);
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.fillRect(xCenter - candleWidth / 2, bodyTop, candleWidth, bodyHeight);

        if (index % Math.ceil(series.length / 8) === 0 || index === series.length - 1) {
            ctx.fillStyle = '#475569';
            ctx.fillText(item.label, xCenter, height - padding.bottom + 8);
        }
    });

    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    series.forEach((item, index) => {
        const avgY = mapY(item.average);
        const x = padding.left + xStep * index + xStep / 2;
        if (index === 0) ctx.moveTo(x, avgY);
        else ctx.lineTo(x, avgY);
    });
    ctx.stroke();

    ctx.fillStyle = '#2563eb';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Rata-rata per bulan', padding.left, padding.top - 10);
}

function renderChart(data) {
    const series = buildCandleSeries(data);
    renderChartSummary(series);
    drawCandleChart(series);
}

function filterData() {
    const searchValue = document.getElementById('search-input').value.trim().toLowerCase();
    const regionValue = document.getElementById('region-select').value;

    filteredData = originalData.filter(item => {
        const matchesRegion = !regionValue || item.Region === regionValue;
        const matchesSearch = !searchValue ||
            String(item['Order ID']).includes(searchValue) ||
            (item['Customer Name'] || '').toLowerCase().includes(searchValue) ||
            (item.City || '').toLowerCase().includes(searchValue) ||
            (item['Product Name'] || '').toLowerCase().includes(searchValue);

        return matchesRegion && matchesSearch;
    });

    updateOrdersCount(filteredData.length);
    renderChart(filteredData);
    renderTable(filteredData);
}

function enableControls() {
    document.getElementById('search-input').disabled = false;
    document.getElementById('region-select').disabled = false;
    document.getElementById('search-input').addEventListener('input', filterData);
    document.getElementById('region-select').addEventListener('change', filterData);
}

function summarizeData(data) {
    const totalSales = data.reduce((sum, item) => sum + (item.Sales || 0), 0);
    const totalProfit = data.reduce((sum, item) => sum + (item.Profit || 0), 0);
    const regions = Array.from(new Set(data.map(item => item.Region).filter(Boolean))).sort();
    return { totalOrders: data.length, totalSales, totalProfit, regions };
}

function setDataAndRender(data) {
    originalData = data;
    filteredData = data;
    const stats = summarizeData(data);
    const topCategory = getTopCategory(data);

    buildSummaryCards(stats);
    populateFilters(data);
    renderChart(data);
    renderTable(data);
    updateOrdersCount(data.length);
    updatePageMetadata(stats, topCategory);
    enableControls();
}
