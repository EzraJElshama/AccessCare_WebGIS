var API_PUSKESMAS = "api/puskesmas.php";
var API_BATAS = "api/batas.php";
var GEOSERVER_WMS = "http://localhost:8080/geoserver/wms";
var LAYER_BATAS = "accesscare:admin_GK";

var dataSemua = [];
var dataTampil = [];
var markers = {};
var bufferAktif = false;
var batas = null;
var pertamaKali = true;

function el(id) {
    return document.getElementById(id);
}

function esc(teks) {
    return String(teks == null ? "" : teks).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
}

function fmt(angka, desimal) {
    return Number(angka).toLocaleString("id-ID", {
        minimumFractionDigits: desimal,
        maximumFractionDigits: desimal
    });
}

function pesan(teks, jenis) {
    var kotak = document.createElement("div");
    kotak.className = "alert alert-" + jenis + " alert-dismissible shadow-sm py-2";
    kotak.innerHTML = esc(teks) + "<button type=\"button\" class=\"btn-close\" data-bs-dismiss=\"alert\"></button>";
    el("alert-area").appendChild(kotak);
    setTimeout(function () { kotak.remove(); }, 7000);
}

var map = L.map("map").setView([-7.9687883, 110.6439972], 2);

var osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors"
});

var esri = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
    attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community"
});

osm.addTo(map);

var wmsBatas = L.Geoserver.wms(GEOSERVER_WMS, {
    layers: LAYER_BATAS,
    transparent: true,
    format: "image/png",
    opacity: 0.45,
    zIndex: 5
});
wmsBatas.addTo(map);

wmsBatas.once("tileerror", function () {
    pesan("Layer WMS tidak dapat dimuat. Pastikan GeoServer berjalan di localhost:8080.", "warning");
});

var layerMarker = L.layerGroup().addTo(map);
var layerBuffer = L.layerGroup();
var layerBelum = L.layerGroup();

var baseMaps = {
    "OpenStreetMap": osm,
    "Esri World Imagery": esri,
};

var overlayMaps = {
    "Batas kecamatan (WMS)": wmsBatas,
    "Puskesmas": layerMarker
};
L.control.layers(baseMaps, overlayMaps, { position: "topleft", collapsed: true }).addTo(map);
L.control.scale({ position: "bottomleft", imperial: false }).addTo(map);

function buatIkon(warna, isi) {
    return L.divIcon({
        className: "",
        html: "<svg width=\"30\" height=\"42\" viewBox=\"0 0 30 42\" xmlns=\"http://www.w3.org/2000/svg\">" +
            "<path d=\"M15 1C7.3 1 1 7.2 1 14.9c0 10.3 14 26.1 14 26.1s14-15.8 14-26.1C29 7.2 22.7 1 15 1z\" fill=\"" + warna + "\" stroke=\"#fff\" stroke-width=\"2\"/>" +
            isi + "</svg>",
        iconSize: [30, 42],
        iconAnchor: [15, 41],
        popupAnchor: [0, -36],
        tooltipAnchor: [14, -24]
    });
}

var ikonInap = buatIkon("#100F80", "<path d=\"M15 9v12M9 15h12\" stroke=\"#fff\" stroke-width=\"3\" stroke-linecap=\"round\"/>");
var ikonNon = buatIkon("#9D53DD", "<circle cx=\"15\" cy=\"15\" r=\"5.5\" fill=\"#fff\"/>");

function badge(p, teks) {
    return "<span class=\"badge " + (p.kemampuan === "RAWAT INAP" ? "badge-inap" : "badge-non") + "\">" + esc(teks || p.kemampuan) + "</span>";
}

function isiPopup(p) {
    return "<div class=\"popup-ac\">" +
        "<div class=\"popup-title\">" + esc(p.nama_fas) + "</div>" + badge(p) +
        "<table>" +
        "<tr><th>Kode</th><td>" + esc(p.kode_sarana) + "</td></tr>" +
        "<tr><th>Alamat</th><td>" + esc(p.alamat) + "</td></tr>" +
        "<tr><th>Paramedis</th><td>" + esc(p.paramedis) + " orang</td></tr>" +
        "<tr><th>Koordinat</th><td>" + p.latitude + ", " + p.longitude + "</td></tr>" +
        "</table></div>";
}

function gambarMarker() {
    layerMarker.clearLayers();
    markers = {};

    dataTampil.forEach(function (p) {
        var marker = L.marker([p.latitude, p.longitude], {
            icon: p.kemampuan === "RAWAT INAP" ? ikonInap : ikonNon
        });
        marker.bindPopup(isiPopup(p), { maxWidth: 300 });
        marker.bindTooltip(p.nama_fas, { direction: "top", offset: [0, -30] });
        marker.addTo(layerMarker);
        markers[p.id] = marker;
    });
}

function fokus(id) {
    if (!markers[id]) {
        el("cari-teks").value = "";
        el("cari-kemampuan").value = "";
        terapkanFilter();
    }
    var marker = markers[id];
    if (marker) {
        map.setView(marker.getLatLng(), Math.max(map.getZoom(), 13));
        marker.openPopup();
    }
}

function gabung(daftar) {
    return daftar.length === 1 ? daftar[0] : turf.union(turf.featureCollection(daftar));
}

function muatBatas() {
    return fetch(API_BATAS)
        .then(function (res) { return res.json(); })
        .then(function (fc) {
            var fitur = fc.features.filter(function (f) { return f.geometry; });
            var sederhana = turf.simplify(turf.featureCollection(fitur), { tolerance: 0.0003, highQuality: false });
            batas = gabung(sederhana.features);
        })
        .catch(function () {
            batas = null;
        });
}

function setStatistik(persen, belum, catatan) {
    el("st-persen").textContent = persen;
    el("st-belum").textContent = belum;
    el("st-catatan").textContent = catatan;
    el("bar-cakupan").style.width = (parseFloat(String(persen).replace(",", ".")) || 0) + "%";
}

function hitungBuffer() {
    layerBuffer.clearLayers();
    layerBelum.clearLayers();

    if (!bufferAktif) return;

    if (dataTampil.length === 0) {
        setStatistik("-", "-", "Tidak ada puskesmas yang cocok dengan filter.");
        return;
    }

    var km = parseFloat(el("slider-buffer").value);

    var lingkaran = dataTampil.map(function (p) {
        return turf.circle([p.longitude, p.latitude], km, { steps: 64, units: "kilometers" });
    });
    var gabungan = gabung(lingkaran);

    L.geoJSON(gabungan, {
        interactive: false,
        style: { color: "#186A1C", weight: 1.5, fillColor: "#AEE41F", fillOpacity: 0.35 }
    }).addTo(layerBuffer);

    if (!batas) {
        setStatistik("-", "-", "Batas kabupaten dari GeoServer tidak tersedia, luas tidak dapat dihitung.");
        return;
    }

    var belum = turf.difference(turf.featureCollection([batas, gabungan]));
    var luasBatas = turf.area(batas) / 1e6;
    var luasBelum = belum ? turf.area(belum) / 1e6 : 0;
    var luasTerjangkau = luasBatas - luasBelum;

    if (belum) {
        L.geoJSON(belum, {
            interactive: false,
            style: { color: "#100F80", weight: 1.5, dashArray: "5 4", fillColor: "#AA8EDF", fillOpacity: 0.5 }
        }).addTo(layerBelum);
    }

    setStatistik(
        fmt(luasTerjangkau / luasBatas * 100, 1) + "%",
        fmt(luasBelum, 1) + " km\u00B2",
        "Terjangkau " + fmt(luasTerjangkau, 1) + " km\u00B2 dari " + fmt(luasBatas, 1) +
        " km\u00B2 wilayah. Radius garis lurus, bukan jarak tempuh lewat jalan."
    );
}

function bukaBuffer(buka) {
    bufferAktif = buka;
    el("panel-buffer").hidden = !buka;
    el("menu-buffer").classList.toggle("active", buka);

    if (buka) {
        layerBuffer.addTo(map);
        layerBelum.addTo(map);
        if (!batas) muatBatas().then(hitungBuffer);
        hitungBuffer();
    } else {
        map.removeLayer(layerBuffer);
        map.removeLayer(layerBelum);
        hitungBuffer();
    }
}

el("menu-buffer").addEventListener("click", function (e) {
    e.preventDefault();
    bukaBuffer(!bufferAktif);
});

el("tutup-buffer").addEventListener("click", function () {
    bukaBuffer(false);
});

el("slider-buffer").addEventListener("input", function () {
    el("nilai-radius").textContent = fmt(this.value, 1) + " km";
    hitungBuffer();
});

function renderDaftar() {
    el("cari-jumlah").textContent = "Menampilkan " + dataTampil.length + " dari " + dataSemua.length;
    el("cari-daftar").innerHTML = "";

    dataTampil.forEach(function (p) {
        var tombol = document.createElement("button");
        tombol.type = "button";
        tombol.className = "list-group-item list-group-item-action px-1 py-1 small d-flex justify-content-between align-items-center";
        tombol.innerHTML = "<span>" + esc(p.nama_fas) + "</span>" + badge(p, p.kemampuan === "RAWAT INAP" ? "Inap" : "Non");
        tombol.addEventListener("click", function () { fokus(p.id); });
        el("cari-daftar").appendChild(tombol);
    });
}

function terapkanFilter() {
    var kata = el("cari-teks").value.trim().toLowerCase();
    var kemampuan = el("cari-kemampuan").value;

    dataTampil = dataSemua.filter(function (p) {
        var teks = (p.nama_fas + " " + p.alamat + " " + p.kode_sarana).toLowerCase();
        return (kemampuan === "" || p.kemampuan === kemampuan) && teks.indexOf(kata) !== -1;
    });

    gambarMarker();
    renderDaftar();
    hitungBuffer();
}

function bukaFilter(buka) {
    el("panel-filter").hidden = !buka;
    el("menu-filter").classList.toggle("active", buka);
}

el("menu-filter").addEventListener("click", function (e) {
    e.preventDefault();
    bukaFilter(el("panel-filter").hidden);
});

el("tutup-filter").addEventListener("click", function () {
    bukaFilter(false);
});

el("cari-teks").addEventListener("input", terapkanFilter);
el("cari-kemampuan").addEventListener("change", terapkanFilter);

el("cari-reset").addEventListener("click", function () {
    el("cari-teks").value = "";
    el("cari-kemampuan").value = "";
    terapkanFilter();
});

function muatData() {
    return fetch(API_PUSKESMAS)
        .then(function (res) {
            return res.json().then(function (json) {
                if (!res.ok) throw new Error(json.error);
                return json;
            });
        })
        .then(function (data) {
            dataSemua = data;
            terapkanFilter();

            if (pertamaKali) {
                pertamaKali = false;
                if (data.length) {
                    map.fitBounds(data.map(function (p) { return [p.latitude, p.longitude]; }), { padding: [40, 40] });
                }
                var id = parseInt(new URLSearchParams(location.search).get("id"), 10);
                if (id) fokus(id);
            }
        })
        .catch(function (err) {
            pesan("Data puskesmas gagal dimuat: " + err.message + ". Pastikan Apache dan MySQL (XAMPP) berjalan.", "danger");
        });
}

var modalTabel = el("tabelModal");

modalTabel.addEventListener("show.bs.modal", function () {
    if (!el("tabel-frame").getAttribute("src")) {
        el("tabel-frame").setAttribute("src", "tabel.html?embed=1");
    }
});

modalTabel.addEventListener("hidden.bs.modal", muatData);

window.addEventListener("message", function (e) {
    if (e.origin !== location.origin || e.data.type !== "fokus") return;

    bootstrap.Modal.getInstance(modalTabel).hide();
    modalTabel.addEventListener("hidden.bs.modal", function satuKali() {
        modalTabel.removeEventListener("hidden.bs.modal", satuKali);
        muatData().then(function () { fokus(e.data.id); });
    });
});

document.querySelectorAll("#navMenu .nav-link").forEach(function (tautan) {
    tautan.addEventListener("click", function () {
        if (el("navMenu").classList.contains("show")) {
            bootstrap.Collapse.getOrCreateInstance(el("navMenu")).hide();
        }
    });
});

if (window.innerWidth < 768) {
    el("legend-body").classList.remove("show");
    document.querySelector("#legend [data-bs-toggle='collapse']").setAttribute("aria-expanded", "false");
}

muatBatas();
muatData();
