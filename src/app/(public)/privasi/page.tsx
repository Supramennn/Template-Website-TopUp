import type { Metadata } from "next";

import { PageHeader, Prose } from "@/components/layout/PageHeader";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: "Kebijakan privasi dan pengelolaan data pribadi pelanggan.",
};

// TODO(konfirmasi): tinjau dengan penasihat hukum klien, termasuk dasar
// pemrosesan, masa retensi, dan proses permintaan penghapusan data.
export default async function PrivacyPage() {
  const settings = await getSiteSettings();

  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Kebijakan Privasi"
        description={`Kami menghormati privasi kamu. Kebijakan ini menjelaskan data yang dikumpulkan ${settings.name} dan cara penggunaannya.`}
      />

      <Prose>
        <h2>1. Data yang kami kumpulkan</h2>
        <ul>
          <li>
            <strong>Data pesanan:</strong> kode pesanan, game, nominal, data
            akun game (misalnya User ID dan Zone ID), serta status transaksi.
          </li>
          <li>
            <strong>Data kontak:</strong> nomor WhatsApp wajib dan email
            opsional untuk notifikasi dan bantuan.
          </li>
          <li>
            <strong>Data pembayaran:</strong> metode pembayaran, nominal, dan
            status pembayaran. Data kartu tidak disimpan oleh kami; pembayaran
            diproses oleh Midtrans.
          </li>
          <li>
            <strong>Data teknis:</strong> alamat IP dan informasi perangkat
            terbatas untuk keamanan, pencegahan penyalahgunaan, dan rate
            limiting.
          </li>
        </ul>

        <h2>2. Tujuan penggunaan</h2>
        <p>
          Data digunakan untuk memproses pesanan, mengirim item ke akun game,
          mengirim notifikasi status, menangani refund dan keluhan, mencegah
          penipuan, serta memenuhi kewajiban hukum yang berlaku.
        </p>

        <h2>3. Dasar pemrosesan</h2>
        <p>
          Kami memproses data untuk melaksanakan pesanan yang kamu minta,
          memenuhi kewajiban hukum, dan menjaga kepentingan sah kami dalam
          mencegah penyalahgunaan layanan. Untuk komunikasi pemasaran (jika
          ada), kami akan meminta persetujuan terlebih dahulu.
        </p>

        <h2>4. Pembagian data</h2>
        <p>
          Data dapat dibagikan secara terbatas kepada penyedia layanan yang
          diperlukan untuk memproses pesanan, antara lain Midtrans (pembayaran),
          penyedia infrastruktur database, supplier produk digital, dan gateway
          notifikasi WhatsApp. Mereka hanya menerima data yang diperlukan untuk
          menjalankan fungsinya.
        </p>

        <h2>5. Penyimpanan dan keamanan</h2>
        <p>
          Data disimpan pada infrastruktur cloud dengan akses terbatas. Kami
          menerapkan kontrol akses, enkripsi transportasi, dan pencatatan aksi
          admin. Tidak ada sistem yang sepenuhnya bebas risiko, tetapi kami
          berupaya menjaga data sesuai praktik keamanan yang wajar.
        </p>

        <h2>6. Masa retensi</h2>
        <p>
          Data transaksi disimpan selama diperlukan untuk keperluan operasional,
          pembukuan, penanganan sengketa, dan kewajiban hukum. Setelah itu data
          dapat dihapus atau dianonimkan.
        </p>

        <h2>7. Hak kamu</h2>
        <p>
          Kamu dapat meminta informasi, koreksi, atau penghapusan data pribadi
          yang kami simpan, sejauh tidak bertentangan dengan kewajiban hukum.
          Hubungi{" "}
          <a href={`mailto:${settings.contactEmail}`}>
            {settings.contactEmail}
          </a>{" "}
          atau WhatsApp admin untuk mengajukan permintaan.
        </p>

        <h2>8. Perubahan kebijakan</h2>
        <p>
          Kebijakan ini dapat diperbarui. Perubahan material akan ditampilkan
          pada halaman ini. Penggunaan layanan setelah pembaruan berarti kamu
          menyetujui kebijakan yang berlaku.
        </p>
      </Prose>
    </>
  );
}
