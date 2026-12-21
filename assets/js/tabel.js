var API = "api/puskesmas.php";

var dataSemua = [];
var urutKolom = "id";
var urutNaik = true;
var idHapus = 0;

var embed = new URLSearchParams(location.search).get("embed") === "1";

if (embed) {
    document.body.classList.add("embed");
    document.getElementById("navbar-tabel").hidden = true;
}

var modalForm = new bootstrap.Modal(document.getElementById("formModal"));
var modalHapus = new bootstrap.Modal(document.getElementById("hapusModal"));

function el(id) {
    return document.getElementById(id);
}

function esc(teks) {
    return String(teks == null ? "" : teks).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
}

function pesan(teks, jenis) {
    var kotak = document.createElement("div");
    kotak.className = "alert alert-" + jenis + " alert-dismissible py-2";
    kotak.innerHTML = esc(teks) + "<button type=\"button\" class=\"btn-close\" data-bs-dismiss=\"alert\"></button>";
    el("alert-tabel").appendChild(kotak);
    setTimeout(function () { kotak.remove(); }, 6000);
}

function kirimAksi(body) {
    return fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    }).then(function (res) {
        return res.json().then(function (json) {
            if (!res.ok) throw new Error(json.error);
            return json;
        });
    });
}

function buatTombol(ikon, kelas, judul, aksi) {
    var tombol = document.createElement("button");
    tombol.type = "button";
    tombol.className = "btn btn-sm " + kelas;
    tombol.title = judul;
    tombol.innerHTML = "<i class=\"bi " + ikon + "\"></i>";
    tombol.addEventListener("click", aksi);
    return tombol;
}

function render() {
    var kemampuan = el("filter-kemampuan").value;

    var daftar = dataSemua.filter(function (p) {
        return kemampuan === "" || p.kemampuan === kemampuan;
    });

    daftar.sort(function (a, b) {
        var x = a[urutKolom];
        var y = b[urutKolom];
        var selisih = typeof x === "number" ? x - y : String(x).localeCompare(String(y), "id");
        return urutNaik ? selisih : -selisih;
    });

    document.querySelectorAll("thead th[data-kolom]").forEach(function (th) {
        var arah = urutNaik ? "bi-caret-up-fill" : "bi-caret-down-fill";
        th.querySelector("i").className = "bi " + (th.dataset.kolom === urutKolom ? arah : "");
    });

    el("isi-tabel").innerHTML = "";

    if (daftar.length === 0) {
        el("isi-tabel").innerHTML = "<tr><td colspan=\"9\" class=\"text-center text-body-secondary py-4\">Tidak ada data.</td></tr>";
    }

    daftar.forEach(function (p) {
        var tr = document.createElement("tr");
        tr.innerHTML =
            "<td>" + p.id + "</td>" +
            "<td>" + esc(p.kode_sarana) + "</td>" +
            "<td class=\"fw-medium text-nowrap\">" + esc(p.nama_fas) + "</td>" +
            "<td class=\"alamat\" title=\"" + esc(p.alamat) + "\">" + esc(p.alamat) + "</td>" +
            "<td>" + p.longitude + "</td>" +
            "<td>" + p.latitude + "</td>" +
            "<td><span class=\"badge " + (p.kemampuan === "RAWAT INAP" ? "badge-inap" : "badge-non") + "\">" + esc(p.kemampuan) + "</span></td>" +
            "<td class=\"text-end\">" + p.paramedis + "</td>" +
            "<td class=\"text-nowrap\"></td>";

        var aksi = tr.lastChild;
        aksi.appendChild(buatTombol("bi-geo-alt", "btn-outline-success", "Lihat di peta", function () { lihatDiPeta(p.id); }));
        aksi.appendChild(document.createTextNode(" "));
        aksi.appendChild(buatTombol("bi-pencil", "btn-outline-primary", "Ubah", function () { bukaForm(p); }));
        aksi.appendChild(document.createTextNode(" "));
        aksi.appendChild(buatTombol("bi-trash", "btn-outline-danger", "Hapus", function () { bukaHapus(p); }));

        el("isi-tabel").appendChild(tr);
    });
}

function muatData() {
    return fetch(API)
        .then(function (res) {
            return res.json().then(function (json) {
                if (!res.ok) throw new Error(json.error);
                return json;
            });
        })
        .then(function (data) {
            dataSemua = data;
            render();
        })
        .catch(function (err) {
            el("isi-tabel").innerHTML = "<tr><td colspan=\"9\" class=\"text-center text-danger py-4\">Gagal memuat data: " + esc(err.message) + "</td></tr>";
        });
}

function lihatDiPeta(id) {
    if (embed) {
        window.parent.postMessage({ type: "fokus", id: id }, location.origin);
    } else {
        location.href = "peta.html?id=" + id;
    }
}

document.querySelectorAll("thead th[data-kolom]").forEach(function (th) {
    th.addEventListener("click", function () {
        urutNaik = urutKolom === th.dataset.kolom ? !urutNaik : true;
        urutKolom = th.dataset.kolom;
        render();
    });
});

el("filter-kemampuan").addEventListener("change", render);

function bukaForm(p) {
    var data = p || { id: "", kode_sarana: "", nama_fas: "", alamat: "", longitude: "", latitude: "", kemampuan: "RAWAT INAP", paramedis: 0 };

    el("formModalLabel").textContent = p ? "Ubah data (ID " + p.id + ")" : "Tambah data";
    el("f-id").value = data.id;
    el("f-kode").value = data.kode_sarana;
    el("f-nama").value = data.nama_fas;
    el("f-alamat").value = data.alamat;
    el("f-lon").value = data.longitude;
    el("f-lat").value = data.latitude;
    el("f-kemampuan").value = data.kemampuan;
    el("f-paramedis").value = data.paramedis;
    el("f-galat").hidden = true;

    modalForm.show();
}

el("btn-tambah").addEventListener("click", function () {
    bukaForm(null);
});

el("form-puskesmas").addEventListener("submit", function (e) {
    e.preventDefault();
    el("f-simpan").disabled = true;

    kirimAksi({
        action: el("f-id").value ? "update" : "create",
        id: parseInt(el("f-id").value, 10) || 0,
        kode_sarana: el("f-kode").value.trim(),
        nama_fas: el("f-nama").value.trim(),
        alamat: el("f-alamat").value.trim(),
        longitude: el("f-lon").value.trim().replace(",", "."),
        latitude: el("f-lat").value.trim().replace(",", "."),
        kemampuan: el("f-kemampuan").value,
        paramedis: el("f-paramedis").value
    })
        .then(function (hasil) {
            modalForm.hide();
            pesan(hasil.message, "success");
            return muatData();
        })
        .catch(function (err) {
            el("f-galat").textContent = err.message;
            el("f-galat").hidden = false;
        })
        .then(function () {
            el("f-simpan").disabled = false;
        });
});

function bukaHapus(p) {
    idHapus = p.id;
    el("hapus-nama").textContent = p.nama_fas;
    modalHapus.show();
}

el("hapus-ya").addEventListener("click", function () {
    kirimAksi({ action: "delete", id: idHapus })
        .then(function (hasil) {
            pesan(hasil.message, "success");
            return muatData();
        })
        .catch(function (err) {
            pesan(err.message, "danger");
        })
        .then(function () {
            modalHapus.hide();
        });
});

muatData();
