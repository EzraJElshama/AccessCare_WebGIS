<?php
header("Content-Type: application/json; charset=utf-8");
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

function kirim($data, $kode = 200)
{
    http_response_code($kode);
    exit(json_encode($data, JSON_UNESCAPED_UNICODE));
}

try {
    $conn = new mysqli("localhost", "root", "", "faskes");
    $conn->set_charset("utf8mb4");
} catch (Throwable $e) {
    kirim(["error" => "Koneksi database gagal: " . $e->getMessage()], 500);
}
