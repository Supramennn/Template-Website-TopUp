import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Pertanyaan yang sering diajukan seputar top up game.",
};

export default async function FaqPage() {
  const settings = await getSiteSettings();

  const faqs = [
    {
      question: "Apakah perlu membuat akun untuk top up?",
      answer:
        "Tidak. Checkout dapat dilakukan sebagai tamu. Cukup isi data akun game, nomor WhatsApp aktif, dan email jika ingin menerima salinan bukti pesanan.",
    },
    {
      question: "Bagaimana cara top up?",
      answer:
        "Pilih game di beranda, masukkan User ID atau data akun yang diminta, pilih nominal, isi nomor WhatsApp, lalu periksa ringkasan dan tekan Beli Sekarang. Setelah itu pilih metode pembayaran di halaman pembayaran.",
    },
    {
      question: "Metode pembayaran apa saja yang tersedia?",
      answer:
        "Pembayaran diproses oleh Midtrans. Metode yang tersedia dapat mencakup QRIS, virtual account bank, dan e-wallet seperti GoPay atau ShopeePay. Daftar final tampil di halaman pembayaran.",
    },
    {
      question: "Berapa lama item diproses?",
      answer:
        "Item dikirim ke supplier secara otomatis setelah pembayaran terverifikasi. Pada kondisi normal proses selesai dalam hitungan detik hingga beberapa menit. Jika supplier sedang lambat, status pesanan akan berubah menjadi Diproses dan dipantau otomatis.",
    },
    {
      question: "Bagaimana cara mengecek status pesanan?",
      answer:
        "Simpan kode pesanan yang tampil setelah checkout. Kode tersebut dipakai untuk membuka halaman status pesanan. Notifikasi perubahan status juga dikirim ke WhatsApp yang kamu isi.",
    },
    {
      question: "Apa yang terjadi jika top up gagal?",
      answer:
        "Jika pembayaran sudah berhasil tetapi item gagal dikirim, pesanan masuk antrean refund. Refund otomatis dicoba melalui Midtrans. Jika metode pembayaran tidak mendukung refund otomatis, admin akan memproses refund manual dan statusnya tampil di halaman pesanan.",
    },
    {
      question: "Apakah data akun game saya aman?",
      answer:
        "Data hanya dipakai untuk memproses pesanan dan disimpan seperlunya. Pembayaran diproses oleh Midtrans; kami tidak menyimpan data kartu. Lihat Kebijakan Privasi untuk rincian.",
    },
    {
      question: "Bagaimana jika saya salah memasukkan User ID?",
      answer:
        "Periksa kembali data sebelum membayar. Item yang sudah terkirim ke akun tidak dapat ditarik kembali. Jika ragu, hubungi admin sebelum menyelesaikan pembayaran.",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Bantuan"
        title="Pertanyaan yang sering diajukan"
        description={`Hal-hal umum tentang top up di ${settings.name}. Jika belum terjawab, hubungi admin melalui WhatsApp.`}
      />

      <div className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-3xl space-y-3">
          {faqs.map((faq) => (
            <details
              key={faq.question}
              className="card-surface group px-5 py-4 [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink">
                {faq.question}
                <span
                  aria-hidden="true"
                  className="grid size-7 shrink-0 place-items-center rounded-full border border-line text-muted transition group-open:rotate-45 group-open:border-[var(--neon)] group-open:text-neon"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-6 text-muted">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </>
  );
}
