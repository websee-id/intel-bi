document.addEventListener('DOMContentLoaded', () => {
    // Mock Data for Top Regions
    const topRegions = [
        { name: "Jawa Barat", budget: "2.31B", width: "90%" },
        { name: "Jawa Timur", budget: "1.65B", width: "80%" },
        { name: "DKI Jakarta", budget: "1.44B", width: "70%" },
        { name: "Jawa Tengah", budget: "1.12B", width: "60%" },
        { name: "Sumatera Utara", budget: "0.98B", width: "50%" },
        { name: "Banten", budget: "0.72B", width: "40%" },
        { name: "Riau", budget: "0.65B", width: "35%" },
        { name: "Kalimantan Timur", budget: "0.58B", width: "30%" },
        { name: "Sumatera Selatan", budget: "0.55B", width: "25%" },
        { name: "Bali", budget: "0.42B", width: "20%" }
    ];

    // Mock Data for Top Institutions
    const topInstitutions = [
        { name: "Kementerian Pendidikan, Kebudayaan, Riset dan Teknologi", budget: "1.892.450.000", width: "100%" },
        { name: "Kementerian Kesehatan", budget: "1.425.760.000", width: "80%" },
        { name: "Pemerintah Provinsi Jawa Barat", budget: "1.102.350.000", width: "65%" },
        { name: "Pemerintah Provinsi Jawa Timur", budget: "986.720.000", width: "55%" },
        { name: "Kementerian Agama", budget: "842.310.000", width: "45%" },
        { name: "Pemerintah Provinsi Jawa Tengah", budget: "713.540.000", width: "35%" },
        { name: "Kementerian Dalam Negeri", budget: "612.480.000", width: "30%" },
        { name: "Pemerintah Provinsi Sumatera Utara", budget: "498.670.000", width: "25%" },
        { name: "Pemerintah Kota Bandung", budget: "423.250.000", width: "20%" },
        { name: "Pemerintah Provinsi Sumatera Selatan", budget: "355.110.000", width: "15%" }
    ];

    // Mock Data for Procurement Table
    const tableData = [
        { rup: "53125421", name: "Pengadaan Laptop untuk Tenaga Pendidik", inst: "Kementerian Pendidikan, Kebudayaan, Riset dan Teknologi", year: "2025", budget: "125.000.000.000", keyword: "laptop", keywordClass: "tag-green", category: "IT", catClass: "tag-gray", notes: "Potensial laptop procurement" },
        { rup: "53125422", name: "Pengadaan Komputer All-in-One untuk Unit Kerja", inst: "Kementerian Kesehatan", year: "2025", budget: "98.750.000.000", keyword: "komputer", keywordClass: "tag-green", category: "IT", catClass: "tag-gray", notes: "Check specification", rowClass: "bg-yellow-50" },
        { rup: "53125423", name: "Pengadaan Server dan Storage", inst: "Pemerintah Provinsi Jawa Barat", year: "2025", budget: "82.400.000.000", keyword: "server", keywordClass: "tag-green", category: "IT", catClass: "tag-gray", notes: "Data center upgrade", rowClass: "bg-yellow-50" },
        { rup: "53125424", name: "Pengadaan PC Desktop untuk Laboratorium", inst: "Pemerintah Kota Bandung", year: "2025", budget: "36.500.000.000", keyword: "pc", keywordClass: "tag-green", category: "IT", catClass: "tag-gray", notes: "Potensial PC procurement" },
        { rup: "53125425", name: "Pengadaan Prosesor untuk Server", inst: "Kementerian Komunikasi dan Informatika", year: "2025", budget: "28.900.000.000", keyword: "prosesor", keywordClass: "tag-green", category: "IT", catClass: "tag-gray", notes: "Check compatibility" },
        { rup: "53125426", name: "Pengadaan Peralatan ATK", inst: "Pemerintah Kabupaten Sleman", year: "2025", budget: "12.750.000.000", keyword: "-", keywordClass: "", category: "Non-IT", catClass: "tag-gray", notes: "Excluded: ATK" },
        { rup: "53125427", name: "Perjalanan Dinas Dalam Negeri", inst: "Kementerian Perhubungan", year: "2025", budget: "9.850.000.000", keyword: "-", keywordClass: "", category: "Non-IT", catClass: "tag-gray", notes: "Excluded: perjalanan dinas" },
        { rup: "53125428", name: "Pengadaan Laptop untuk Pegawai", inst: "Pemerintah Provinsi Jawa Timur", year: "2025", budget: "8.450.000.000", keyword: "laptop", keywordClass: "tag-green", category: "IT", catClass: "tag-gray", notes: "Potensial laptop procurement", rowClass: "bg-yellow-50" },
        { rup: "53125429", name: "Pengadaan Makanan dan Minuman Rapat", inst: "Kementerian Agama", year: "2025", budget: "6.250.000.000", keyword: "-", keywordClass: "", category: "Non-IT", catClass: "tag-gray", notes: "Excluded: makanan, rapat" },
        { rup: "53125430", name: "Pengadaan Switch dan Access Point", inst: "Pemerintah Kota Surabaya", year: "2025", budget: "5.750.000.000", keyword: "-", keywordClass: "", category: "IT", catClass: "tag-gray", notes: "Network equipment" }
    ];

    // Render Top Regions
    const regionsContainer = document.getElementById('top-regions-list');
    if (regionsContainer) {
        regionsContainer.innerHTML = topRegions.map((r, i) => `
            <div class="region-item">
                <div class="col-num">${i + 1}</div>
                <div class="col-name">${r.name}</div>
                <div class="col-val">${r.budget}</div>
                <div class="region-bar-container">
                    <div class="region-bar" style="width: ${r.width}"></div>
                </div>
            </div>
        `).join('');
    }

    // Render Top Institutions
    const institutionsContainer = document.getElementById('top-institutions-chart');
    if (institutionsContainer) {
        institutionsContainer.innerHTML = topInstitutions.map((r) => `
            <div class="inst-row">
                <div class="inst-name" title="${r.name}">${r.name}</div>
                <div class="inst-bar-wrapper">
                    <div class="inst-bar" style="width: ${r.width}"></div>
                    <div class="inst-val">${r.budget}</div>
                </div>
            </div>
        `).join('') + `
            <div class="inst-axis">
                <span>0</span>
                <span>500.000.000</span>
                <span>1.000.000.000</span>
                <span>1.500.000.000</span>
                <span>2.000.000.000</span>
                <span>Budget (Rp)</span>
            </div>
        `;
    }

    // Render Table
    const tbody = document.getElementById('opportunities-table-body');
    if (tbody) {
        tbody.innerHTML = tableData.map((row) => `
            <tr style="${row.rowClass ? 'background-color: #fefce8;' : ''}">
                <td class="chevron">&gt;</td>
                <td>${row.rup}</td>
                <td>${row.name}</td>
                <td>${row.inst}</td>
                <td>${row.year}</td>
                <td>${row.budget}</td>
                <td><span class="tag-highlight ${row.keywordClass}">${row.keyword}</span></td>
                <td><span class="tag-highlight ${row.catClass}">${row.category}</span></td>
                <td>${row.notes}</td>
            </tr>
        `).join('');
    }
});
