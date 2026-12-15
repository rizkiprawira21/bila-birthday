/* ============================================================
   config.js — semua data personal
   ============================================================ */
window.CONFIG = {
  nama: "Bila",
  namaKamu: "Rizki",

  // 18 Desember, 20 tahun
  ultah: { tanggal: 18, bulan: 12, usia: 20, tahun: 2026 },

  // format YYYY-MM-DD
  jadian: "2026-06-26",

  // musik latar (mulai saat amplop diketuk)
  music: "assets/music/dua-sedjoli.m4a",

  // catatan kecil di kartu dalam amplop
  note: "Ada banyak hal yang ingin aku rayakan bersamamu — mulai dari yang kecil, sampai yang paling besar.",

  // surat lengkap di halaman MOMENT
  surat: `Hai, sayangku,

Selamat ulang tahun, ya, cantik. Dua puluh tahun sudah kamu tumbuh menjadi Bila, dan aku bersyukur telah dipertemukan denganmu.

Terima kasih, sayang, sudah menerima aku di dalam hidupmu — untuk hal-hal kecil yang selalu kamu berikan, dan yang selalu aku ingat. Senyummu, canda tawamu, ceritamu, tangisanmu, bahumu — semuanya berharga bagiku.

Maaf jika aku belum selalu bisa mengerti dan menjadi pasangan yang baik untukmu. Aku berjanji akan terus belajar dan berbenah, memilihmu, dan berada di sisimu.

Di usia yang baru ini, semoga segala yang kamu impikan dimudahkan dan tercapai. Semoga semua yang kamu takutkan menjadi kecil, dan semua yang kamu impikan menjadi besar. Semoga kamu selalu diberi kesehatan, dan ingatlah — selalu ada aku untukmu, ya, sayang.

Aku sayang kamu, selalu.`,

  // pesan di kartu For You
  pesanSingkat: "Kalau kamu buka ini, aku cuma mau bilang: terima kasih sudah jadi rumah yang paling nyaman. Semoga tahun ini kamu dikelilingi hal-hal yang bikin kamu merasa dicintai — karena kamu memang pantas untuk itu.",

  // alasan di buket
  reasons: [
    "Aku bersyukur memiliki kamu, sayang. Terima kasih, ya, sayang, sudah menerima aku di hidupmu.",
    "Sayang, jangan ceroboh terus, ya. Barang-barangnya diingat-ingat lagi, ya, sayang. Kalau kamu takut sama barang-barangmu, minta tolong aku, ya.",
    "Sayang, kamu hebat banget sudah sampai di usia 20 ini. Aku bangga banget sama kamu, dan aku akan selalu mendukung serta mendoakanmu.",
    "Sayang, kamu cantik banget, tahu nggak? Saking cantiknya, kamera aja sampai bingung mau fokus ke mana — tapi aku nggak pernah bingung, fokusku selalu ke kamu.",
    "Ingat aku selalu, ya, sayang. Aku selalu bersedia untukmu: tempat bercerita, tempat kamu pulang, dan tempat berbagi keluh kesah.",
    "Kalau mencintaimu itu pekerjaan, aku rela lembur setiap hari tanpa minta gaji — asal bosnya kamu. Jadi, mau terima aku tetap jadi pekerja setia kamu, ya?"
  ],


  // kupon sayang di halaman For You
  coupons: [
    { title: "Peluk Gratis", desc: "1x peluk tanpa batas waktu", icon: "s-heart" },
    { title: "Didengerin", desc: "1x didengerin sampai selesai", icon: "fl-daisy" },
    { title: "Traktir", desc: "1x traktir makanan favorit kamu", icon: "s-cherry" },
    { title: "Quality Time", desc: "1x jalan berdua tanpa HP", icon: "s-star" }
  ],

  // foto untuk Journey + bingkai di Moment
  photos: [
    { file: "assets/photos/foto6.jpg", label: "birthday girl", caption: "Bali, kuning, dan matahari", pos: "50% 35%" },
    { file: "assets/photos/foto1.jpg", label: "kurasu", caption: "malam di KURASU, kamu cantik banget", pos: "50% 30%" },
    { file: "assets/photos/foto2.jpg", label: "studio date", caption: "studio date, ketawa sampai sakit perut", pos: "50% 30%" },
    { file: "assets/photos/foto4.jpg", label: "the surprise", caption: "mobil penuh kejutan (dan satu pertanyaan besar)", pos: "42% 48%", wide: true },
    { file: "assets/photos/foto3.jpg", label: "mirror selfie", caption: "mirror selfie, momen favorit", pos: "50% 25%" },
    { file: "assets/photos/foto5.jpg", label: "special day", caption: "cantik di hari spesial", pos: "50% 22%" },
    { file: "assets/photos/foto7.jpg", label: "on the road", caption: "senyum manis di kursi belakang", pos: "50% 30%" },
    { file: "assets/photos/foto8.jpg", label: "cafe night", caption: "malam di kafe, kamu yang paling tenang", pos: "50% 30%" },
    { file: "assets/photos/foto9.jpg", label: "with the cat", caption: "kamu + kucing = damai", pos: "40% 50%", wide: true },
    { file: "assets/photos/foto10.jpg", label: "sunset", caption: "KURASU, kamu, dan senja", pos: "50% 32%" }
  ],


  // lagu — file yang belum ada tetap tampil, tinggal taruh MP3-nya
  songs: [
    { judul: "Dua Sedjoli", penyanyi: "Dewa 19", file: "assets/music/dua-sedjoli.m4a", durasi: "1:00" },
    { judul: "Berapa Kali Kita Akan Saling Memaafkan", penyanyi: "Pamungkas", file: "assets/music/berapa-kali-kita-saling-memaafkan.m4a", durasi: "1:00" },
    { judul: "Mirrors", penyanyi: "Justin Timberlake", file: "assets/music/mirrors.mp3", durasi: "1:00" }
  ],



  video: {
    file: "assets/video/video-spesial.mp4",
    caption: "a little moving memory",
    poster: ""
  },

  voice: {
    file: "",
    label: "Pesan suara dari Rizki"
  }
};
