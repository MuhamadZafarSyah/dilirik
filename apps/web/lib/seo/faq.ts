/**
 * Satu sumber FAQ untuk landing dan FAQPage JSON-LD. Google mensyaratkan isi
 * structured data sama dengan yang terbaca pengunjung, jadi jangan disalin.
 */
export const faqItems: ReadonlyArray<{ q: string; a: string }> = [
  {
    q: "Apakah Dilirik menambahkan pengalaman yang tidak pernah aku kerjakan?",
    a: "Tidak. Setiap saran harus menunjuk kalimat asli dan fakta di CV kamu. Saran yang tidak punya pijakan di sana dibuang sebelum kamu melihatnya.",
  },
  {
    q: "Apa bedanya gap beneran dan gap penyajian?",
    a: "Gap beneran berarti tidak ada jejaknya di CV, jadi butuh belajar atau pengalaman baru. Gap penyajian berarti kamu sudah pernah mengerjakannya, tapi kalimat di CV belum menunjukkannya. Hanya jenis kedua yang bisa dibereskan dengan menulis ulang.",
  },
  {
    q: "CV aku berbahasa Inggris. Laporannya berbahasa apa?",
    a: "Penjelasannya berbahasa Indonesia, dan bisa kamu ganti ke bahasa Inggris. Kutipan serta kalimat pengganti tetap mengikuti bahasa CV supaya bisa langsung ditempel.",
  },
  {
    q: "Format CV apa yang bisa dipakai?",
    a: "PDF, DOCX, atau teks yang ditempel langsung. Untuk CV DOCX, revisinya ditulis di berkas aslinya sehingga huruf dan tata letaknya tetap.",
  },
  {
    q: "Apakah Dilirik gratis?",
    a: "Ya, selama masa beta semua fitur gratis dan tidak butuh kartu kredit. Tiap fitur punya kuota bulanan. Membuka lagi hasil untuk CV dan lowongan yang sama tidak memotong kuota analisis.",
  },
  {
    q: "Kalau skorku tinggi, apakah pasti dipanggil interview?",
    a: "Tidak ada yang bisa menjamin itu. Skor hanya mengukur seberapa cocok isi CV dengan syarat yang tertulis di lowongan. Keputusan tetap di tangan perekrut.",
  },
]
