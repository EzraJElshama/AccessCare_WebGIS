# WebGIS: AccessCare

## Deskripsi
WebGIS AccessCare merupakan sistem informasi geografis berbasis web untuk memvisualisasikan, menelusuri, dan mengevaluasi keterjangkauan layanan puskesmas di Kabupaten Gunungkidul melalui analisis buffer mengacu pada SNI 03-1733-2004. Halaman AccessCare mencakup **Landing Page** (`index.html`), **Peta Interaktif** (`peta.html`) dengan filter, basemap, WMS batas kecamatan, serta analisis buffer radius, dan **Tabel Database** (`tabel.html` / modal tabel) untuk pengelolaan data puskesmas.

## Teknologi Pembangun
- **Frontend:** HTML5, CSS3, Bootstrap 5, Bootstrap Icons, Google Fonts (Poppins), JavaScript, jQuery
- **Pemetaan & Analisis Geospasial:** Leaflet.js, `L.Geoserver` (WMS), Turf.js, OpenStreetMap, Esri World Imagery
- **Backend & Database:** PHP, MySQL (XAMPP), GeoServer WMS
- **Pengolahan Data & Tooling:** QGIS, ArcGIS Pro, phpMyAdmin, Visual Studio Code

## Sumber Data
- **Data Geospasial & Fasilitas Kesehatan:** Geoportal Provinsi Daerah Istimewa Yogyakarta (https://geoportal.jogjaprov.go.id/)

## 1. Landing Page
![Landing Page](Landing%20Page.png)

## 2. Peta Interaktif
![Peta Interaktif](Peta%20LeafletJS.png)

## 3. Tabel Database
![Tabel Database](Tabel%20Database.png)

## 4. Buffer Keterjangkauan
![Tabel Database](Buffer.png)
