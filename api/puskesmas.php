<?php
require_once "koneksi.php";

try {
    if ($_SERVER["REQUEST_METHOD"] === "GET") {
        $rows = $conn->query("SELECT * FROM puskesmas ORDER BY id")->fetch_all(MYSQLI_ASSOC);

        kirim(array_map(function ($r) {
            return [
                "id"          => (int) $r["id"],
                "kode_sarana" => (string) $r["kode_sarana"],
                "nama_fas"    => $r["nama_fas"],
                "alamat"      => $r["alamat"],
                "longitude"   => (float) $r["longitude"],
                "latitude"    => (float) $r["latitude"],
                "kemampuan"   => $r["kemampuan"],
                "paramedis"   => (int) $r["paramedis"],
            ];
        }, $rows));
    }

    $in = json_decode(file_get_contents("php://input"), true);
    if ($_SERVER["REQUEST_METHOD"] !== "POST" || !is_array($in)) {
        kirim(["error" => "Permintaan tidak valid."], 400);
    }

    $aksi = $in["action"] ?? "";
    $id = (int) ($in["id"] ?? 0);

    if ($aksi === "delete") {
        $stmt = $conn->prepare("DELETE FROM puskesmas WHERE id = ?");
        $stmt->bind_param("i", $id);
        $stmt->execute();

        if (!$stmt->affected_rows) kirim(["error" => "Data dengan ID $id tidak ditemukan."], 404);
        kirim(["message" => "Data puskesmas ID $id berhasil dihapus."]);
    }

    if ($aksi !== "create" && $aksi !== "update") {
        kirim(["error" => "Aksi tidak dikenal."], 400);
    }

    $kode = trim($in["kode_sarana"] ?? "");
    $nama = trim($in["nama_fas"] ?? "");
    $alamat = trim($in["alamat"] ?? "");
    $lon = $in["longitude"] ?? "";
    $lat = $in["latitude"] ?? "";
    $kemampuan = strtoupper(trim($in["kemampuan"] ?? ""));
    $paramedis = $in["paramedis"] ?? "";

    if ($kode === "" || $nama === "") {
        kirim(["error" => "Kode sarana dan nama fasilitas wajib diisi."], 422);
    }
    if (!is_numeric($lon) || !is_numeric($lat) || abs($lat) > 90 || abs($lon) > 180) {
        kirim(["error" => "Longitude dan latitude harus berupa angka yang valid."], 422);
    }
    if ($kemampuan !== "RAWAT INAP" && $kemampuan !== "NON RAWAT INAP") {
        kirim(["error" => "Kemampuan harus RAWAT INAP atau NON RAWAT INAP."], 422);
    }
    if (!is_numeric($paramedis) || $paramedis < 0 || $paramedis != (int) $paramedis) {
        kirim(["error" => "Jumlah paramedis harus bilangan bulat tidak negatif."], 422);
    }

    $lon = (float) $lon;
    $lat = (float) $lat;
    $paramedis = (int) $paramedis;

    $stmt = $conn->prepare("SELECT id FROM puskesmas WHERE kode_sarana = ? AND id <> ?");
    $stmt->bind_param("si", $kode, $id);
    $stmt->execute();
    if ($stmt->get_result()->num_rows > 0) {
        kirim(["error" => "Kode sarana $kode sudah dipakai data lain."], 422);
    }

    if ($aksi === "create") {
        $id = (int) $conn->query("SELECT COALESCE(MAX(id), 0) + 1 FROM puskesmas")->fetch_row()[0];

        $stmt = $conn->prepare("INSERT INTO puskesmas (id, kode_sarana, nama_fas, alamat, longitude, latitude, kemampuan, paramedis) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("isssddsi", $id, $kode, $nama, $alamat, $lon, $lat, $kemampuan, $paramedis);
        $stmt->execute();

        kirim(["message" => "Puskesmas \"$nama\" berhasil ditambahkan dengan ID $id."], 201);
    }

    if ($id <= 0) kirim(["error" => "ID tidak valid."], 422);

    $stmt = $conn->prepare("UPDATE puskesmas SET kode_sarana = ?, nama_fas = ?, alamat = ?, longitude = ?, latitude = ?, kemampuan = ?, paramedis = ? WHERE id = ?");
    $stmt->bind_param("sssddsii", $kode, $nama, $alamat, $lon, $lat, $kemampuan, $paramedis, $id);
    $stmt->execute();

    kirim(["message" => "Data puskesmas ID $id berhasil diperbarui."]);
} catch (Throwable $e) {
    kirim(["error" => "Kesalahan server: " . $e->getMessage()], 500);
}
