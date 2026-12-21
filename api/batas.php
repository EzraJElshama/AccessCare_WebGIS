<?php
header("Content-Type: application/json; charset=utf-8");

$url = "http://localhost:8080/geoserver/ows?" . http_build_query([
    "service"      => "WFS",
    "version"      => "1.0.0",
    "request"      => "GetFeature",
    "typeName"     => "accesscare:admin_GK",
    "outputFormat" => "application/json",
    "srsName"      => "EPSG:4326",
]);

$hasil = @file_get_contents($url, false, stream_context_create(["http" => ["timeout" => 15]]));
$json = json_decode($hasil ?: "", true);

if (($json["type"] ?? "") !== "FeatureCollection") {
    http_response_code(502);
    exit(json_encode(["error" => "Batas administrasi tidak dapat diambil dari GeoServer."]));
}

exit($hasil);
