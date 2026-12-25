# Checklist Launch & Operasional Whoof Agent

Dokumen ini berisi langkah-langkah praktis yang perlu Anda lengkapi dengan akun pribadi Anda sebelum website dipublikasikan ke publik.

---

## 1. Ganti Data Rekening & QRIS Asli
Buka `index.html` dan cari bagian `#payBoxQris` dan `#payBoxTransfer`:
- **QRIS:** Simpan gambar QRIS merchant Anda sebagai `assets/qris.png`, lalu ganti `<svg class="qris-svg">...</svg>` menjadi `<img src="assets/qris.png" alt="QRIS Whoof Agent" width="120" />`.
- **Transfer Bank:** Ubah nomor rekening BCA/Mandiri dan nama pemilik rekening pada `#accNumber` dan `data-copy`.

---

## 2. Aktifkan Pengiriman Email Otomatis (Gratis via EmailJS / Formspree)
Di `app.js`, ada dua opsi pengiriman email otomatis tanpa perlu membuat server sendiri:

### Opsi A: Menggunakan EmailJS (Direkomendasikan — kirim langsung ke email pembeli)
1. Daftar gratis di [emailjs.com](https://www.emailjs.com/).
2. Hubungkan layanan Gmail/SMTP Anda di menu **Email Services** → catat `Service ID`.
3. Buat template email di **Email Templates** dengan variabel:
   `{{order_id}}`, `{{plan}}`, `{{buyer_name}}`, `{{buyer_email}}`, `{{buyer_wa}}`, `{{payment_method}}`, `{{proof_name}}`.
4. Isi `EMAILJS_CONFIG` di `app.js` dengan `publicKey`, `serviceId`, dan `templateId` Anda.

### Opsi B: Menggunakan Webhook / Formspree / n8n
- Isi URL webhook Anda pada `EMAIL_WEBHOOK_URL` di `app.js`.

---

## 3. Setup Distribusi Aplikasi & Token Multi-Model AI
- **Installer Aplikasi:** Upload file installer aplikasi Whoof Agent (`.exe` / `.dmg` / `.zip`) ke Google Drive privat atau Cloudflare R2 untuk dikirim link-nya ke pembeli setelah konfirmasi pembayaran.
- **Token Multi-Model AI:** Untuk menjual kuota token (1 Juta / 5 Juta / 15 Juta token) lintas model (Gemini, GPT, Claude, DeepSeek), gunakan API router seperti **OpenRouter** (bisa buat *provisioned API key* dengan limit saldo per user) atau **LiteLLM Proxy** di server Anda.

---

## 4. Deploy (Online-kan) Website Gratis
Karena website ini adalah file statis (`index.html`, `styles.css`, `app.js`, `panduan.html`, `assets/`):
- **Vercel:** Jalankan `npx vercel --prod` di folder `g:\AI AGENT\WEBSITE WHOOF AGENT` (atau drag-and-drop folder di dashboard Vercel/Netlify).
- **Cloudflare Pages:** Upload folder langsung di dashboard Cloudflare Pages → hubungkan domain custom Anda (misal `whoofagent.com`).
