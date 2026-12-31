import { Link } from 'react-router-dom'

function Shell({ title, children }) {
  return (
    <main className="min-h-screen bg-[#dfe7ff] px-4 py-12 text-ink">
      <article className="glass-card mx-auto max-w-3xl p-6 sm:p-10">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-primary">Applio</p>
        <h1 className="mb-6 text-3xl font-extrabold">{title}</h1>
        <div className="space-y-4 text-sm leading-relaxed text-muted sm:text-base">{children}</div>
        <nav className="mt-8 flex flex-wrap gap-4 border-t border-ink/10 pt-5 text-sm font-semibold">
          <Link to="/welcome" className="text-primary hover:underline">Tentang Applio</Link>
          <Link to="/privacy" className="text-primary hover:underline">Kebijakan Privasi</Link>
          <Link to="/terms" className="text-primary hover:underline">Syarat Layanan</Link>
        </nav>
      </article>
    </main>
  )
}

export function WelcomePage() {
  return (
    <Shell title="Kelola Lamaran Kerja Lebih Rapi">
      <p>
        Applio adalah aplikasi pribadi untuk mencatat lamaran kerja, memantau status seleksi,
        mengelola jadwal wawancara, menyimpan catatan, dan melihat ringkasan progres pencarian kerja.
      </p>
      <p>
        Pengguna dapat masuk dengan email dan password atau akun Google. Jika memilih Google,
        Applio dapat menghubungkan Google Calendar agar jadwal wawancara tersinkron otomatis.
      </p>
      <p>
        Data lamaran hanya dapat diakses oleh pemilik akun. Applio tidak menjual data pengguna.
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Link to="/login" className="rounded-full bg-primary px-5 py-2.5 font-semibold text-white">
          Login
        </Link>
        <Link to="/register" className="rounded-full border border-primary/30 bg-white/60 px-5 py-2.5 font-semibold text-primary">
          Register
        </Link>
      </div>
    </Shell>
  )
}

export function PrivacyPage() {
  return (
    <Shell title="Kebijakan Privasi">
      <p>Terakhir diperbarui: 31 Desember 2026.</p>
      <p>
        Applio menyimpan data akun (nama, email, dan foto profil dari Google bila tersedia), data
        lamaran kerja, catatan, jadwal wawancara, serta kredensial sesi login.
      </p>
      <p>
        Jika pengguna menghubungkan Google Calendar, Applio menyimpan refresh token Google dalam
        bentuk terenkripsi untuk membuat, memperbarui, atau menghapus event wawancara. Applio tidak
        membaca atau mengubah data Google lain di luar scope yang disetujui pengguna.
      </p>
      <p>
        Data tidak dijual atau dibagikan untuk iklan. Pengguna dapat memutuskan koneksi Google
        Calendar kapan saja melalui pengaturan aplikasi dan dapat meminta penghapusan data dengan
        menghubungi email dukungan di bawah.
      </p>
      <p>Kontak: sahrul.4x@gmail.com</p>
    </Shell>
  )
}

export function TermsPage() {
  return (
    <Shell title="Syarat Layanan">
      <p>Dengan menggunakan Applio, pengguna setuju untuk:</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Memberikan data yang benar saat membuat akun.</li>
        <li>Menjaga kerahasiaan password dan akses akun Google miliknya.</li>
        <li>Menggunakan aplikasi hanya untuk mengelola data lamaran kerja miliknya sendiri.</li>
      </ul>
      <p>
        Applio disediakan apa adanya sebagai alat bantu pencatatan. Pengguna tetap bertanggung jawab
        atas isi data dan penggunaan layanan pihak ketiga seperti Google Calendar.
      </p>
      <p>Kontak: sahrul.4x@gmail.com</p>
    </Shell>
  )
}
