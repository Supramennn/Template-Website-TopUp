import type { Metadata } from "next";

import { PageHeader, Prose } from "@/components/layout/PageHeader";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description: "Syarat dan ketentuan penggunaan layanan top up game.",
};

// TODO(konfirmasi): klien wajib meninjau dan menyesuaikan dokumen hukum ini
// dengan entitas usaha, kebijakan refund, dan yurisdiksi yang berlaku.
export default async function TermsPage() {
  const settings = await getSiteSettings();

  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Syarat & Ketentuan"
        description={`Ketentuan penggunaan layanan ${settings.name}. Dengan melakukan pembelian, kamu dianggap menyetujui ketentuan ini.`}
      />

      <Prose>
        <h2>1. Layanan</h2>
        <p>
          {settings.name} menyediakan layanan pengisian item game digital dan
          voucher. Produk yang ditampilkan dapat berubah sewaktu-waktu sesuai
          ketersediaan supplier. Harga yang berlaku adalah harga final yang
          tampil pada halaman checkout saat pesanan dibuat.
        </p>

        <h2>2. Pesanan dan pembayaran</h2>
        <p>
          Pesanan dibuat setelah kamu mengisi data yang diperlukan dan menekan
          tombol beli. Pembayaran diproses oleh penyedia pembayaran pihak ketiga
          (Midtrans). Pesanan harus dibayar sebelum batas waktu yang tertera.
          Pesanan yang tidak dibayar akan kedaluwarsa secara otomatis.
        </p>
        <p>
          Harga, total, dan status pembayaran dihitung dan diverifikasi di
          server. Kami tidak menerima pembayaran di luar kanal resmi yang
          ditampilkan pada halaman pembayaran.
        </p>

        <h2>3. Data akun game</h2>
        <p>
          Kamu bertanggung jawab atas kebenaran User ID, Zone ID, server, atau
          data akun lain yang dimasukkan. Item dikirim ke akun sesuai data
          tersebut. Kesalahan pengisian data yang menyebabkan item masuk ke akun
          yang salah bukan tanggung jawab kami, dan item yang sudah terkirim
          tidak dapat ditarik kembali.
        </p>

        <h2>4. Proses dan kegagalan</h2>
        <p>
          Setelah pembayaran terverifikasi, pesanan diteruskan ke supplier
          secara otomatis. Jika supplier gagal memproses pesanan, pesanan
          ditandai gagal dan dana masuk antrean refund. Refund otomatis
          diupayakan melalui Midtrans. Jika metode pembayaran tidak mendukung
          refund otomatis, refund diproses manual oleh admin.
        </p>
        <p>
          Waktu proses dapat lebih lama jika supplier sedang mengalami gangguan.
          Status pesanan dapat dipantau melalui halaman pesanan dan notifikasi
          WhatsApp.
        </p>

        <h2>5. Larangan penyalahgunaan</h2>
        <p>
          Dilarang menggunakan layanan untuk penipuan, pencucian uang, atau
          aktivitas yang melanggar hukum. Kami dapat menolak atau menunda
          pesanan yang dicurigai sebagai penyalahgunaan dan berkoordinasi dengan
          pihak berwenang bila diperlukan.
        </p>

        <h2>6. Batasan tanggung jawab</h2>
        <p>
          Layanan disediakan sebagaimana adanya. Kami tidak menjamin bahwa
          layanan akan selalu bebas gangguan. Tanggung jawab kami atas kegagalan
          pengiriman item dibatasi pada pengembalian dana sebesar nilai pesanan
          yang telah dibayar.
        </p>

        <h2>7. Perubahan ketentuan</h2>
        <p>
          Ketentuan ini dapat diperbarui sewaktu-waktu. Versi terbaru berlaku
          sejak dipublikasikan di halaman ini. Untuk pertanyaan, hubungi{" "}
          <a href={`mailto:${settings.contactEmail}`}>
            {settings.contactEmail}
          </a>
          .
        </p>
      </Prose>
    </>
  );
}
