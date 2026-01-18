-- 1. Hapus data lama (Reset) agar bersih dan tidak bentrok ID
TRUNCATE TABLE "public"."gunung" CASCADE;

-- 2. Restore Data Lengkap (Beserta ID dan Tanggal Pembuatan Asli)
INSERT INTO "public"."gunung" 
("id", "created_at", "nama_gunung", "lokasi", "deskripsi", "foto_url", "status_jalur", "ketinggian", "harga_simaksi", "kuota_harian_total") 
VALUES 
('0ff22c48-15a5-40f3-94ec-f7d893ee556f', '2026-01-16 17:15:15.844837+00', 'Gunung Salak', 'Bogor/Sukabumi, Jawa Barat', 'Dikenal dengan jalur yang menantang dan hutan yang sangat rapat. Favorit untuk latihan fisik.', 'https://cyxqiqlrxwefijobgkgo.supabase.co/storage/v1/object/public/foto-gunung/GunungSalak.jpg', 'Buka', '2211', '30000', '100'), 
('2fa3c8c5-e921-44ac-b769-38ef8790b502', '2026-01-16 17:15:15.844837+00', 'Gunung Semeru', 'Malang, Jawa Timur', 'Puncak tertinggi di Pulau Jawa (Mahameru). Ikonik dengan danau Ranu Kumbolo.', 'https://cyxqiqlrxwefijobgkgo.supabase.co/storage/v1/object/public/foto-gunung/GunungSemeru.jpg', 'Tutup', '3676', '29000', '200'), 
('6e12e47c-5d23-47ee-8cf0-353ac51cdfd0', '2026-01-16 17:15:15.844837+00', 'Gunung Gede Pangrango', 'Cianjur, Jawa Barat', 'Favorit pendaki Jawa Barat. Memiliki Alun-alun Surya Kencana yang luas dan penuh bunga Edelweiss.', 'https://cyxqiqlrxwefijobgkgo.supabase.co/storage/v1/object/public/foto-gunung/GunungGedePangrango.jpg', 'Buka', '2958', '35000', '300'), 
('7dd4b341-99dc-4841-a3f6-2141a25f7530', '2026-01-16 17:15:15.844837+00', 'Gunung Rinjani', 'Lombok, NTB', 'Gunung berapi kedua tertinggi di Indonesia dengan Danau Segara Anak yang memukau.', 'https://cyxqiqlrxwefijobgkgo.supabase.co/storage/v1/object/public/foto-gunung/GunungRinjani.jpg', 'Buka', '3726', '150000', '150'), 
('aa1a09ec-fb57-4857-85c2-ba338c15a206', '2026-01-16 17:15:15.844837+00', 'Gunung Prau', 'Wonosobo, Jawa Tengah', 'Spot Golden Sunrise terbaik di Asia Tenggara. Jalur pendek, cocok untuk pemula.', 'https://cyxqiqlrxwefijobgkgo.supabase.co/storage/v1/object/public/foto-gunung/GunungPrau.jpg', 'Buka', '2565', '25000', '250'), 
('d55f377e-2d35-40ab-b7f6-0f2ceda088a4', '2026-01-16 17:15:15.844837+00', 'Gunung Merbabu', 'Boyolali, Jawa Tengah', 'Memiliki sabana rumput yang sangat indah dan pemandangan gagah Gunung Merapi di depannya.', 'https://cyxqiqlrxwefijobgkgo.supabase.co/storage/v1/object/public/foto-gunung/Gunung%20Merbabu.jpg', 'Buka', '3145', '25000', '200');