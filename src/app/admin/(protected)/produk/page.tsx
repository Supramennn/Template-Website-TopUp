import {
  AdminField,
  AdminHeading,
  AdminNotice,
  AdminPanel,
  AdminSelect,
} from "@/components/admin/AdminUi";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { Button } from "@/components/ui/Button";
import {
  deleteProduct,
  saveProduct,
  syncSupplierCatalog,
  toggleProduct,
} from "@/app/admin/actions";
import { getAdminGames, getAdminProducts } from "@/lib/admin/data";
import { formatDateTime, formatIDR } from "@/lib/format";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; result?: string }>;
}) {
  const [{ games }, products, query] = await Promise.all([
    getAdminGames(),
    getAdminProducts(),
    searchParams,
  ]);
  const gameOptions = games.map((game) => ({
    value: game.id,
    label: game.name,
  }));
  const gameNameById = new Map(
    games.map((game) => [game.id, game.name]),
  );

  return (
    <>
      <AdminHeading
        title="Produk dan harga"
        description="Harga jual dihitung server dari harga modal dan margin. Harga di bawah modal tidak dapat disimpan."
        action={
          <form action={syncSupplierCatalog}>
            <Button type="submit" variant="ghost">
              Sinkron supplier
            </Button>
          </form>
        }
      />
      <AdminNotice error={query.error} result={query.result} />

      <AdminPanel title="Tambah produk" className="mb-6">
        {gameOptions.length === 0 ? (
          <p className="text-sm text-muted">
            Tambahkan game terlebih dahulu sebelum membuat produk.
          </p>
        ) : (
          <form action={saveProduct} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AdminSelect
              id="product-new-game"
              label="Game"
              name="game_id"
              options={gameOptions}
              required
            />
            <AdminField id="product-new-name" label="Nama produk" name="name" required />
            <AdminField id="product-new-sku" label="SKU internal" name="sku" required />
            <AdminField
              id="product-new-supplier-sku"
              label="SKU supplier"
              name="supplier_sku"
              hint="Gunakan SKU yang sama dengan katalog supplier agar harga dapat disinkronkan."
            />
            <AdminField id="product-new-base" label="Harga modal (rupiah)" name="base_price" type="number" min={0} step={1} required />
            <AdminSelect
              id="product-new-margin-type"
              label="Jenis margin"
              name="margin_type"
              options={[
                { value: "percent", label: "Persentase" },
                { value: "flat", label: "Nominal rupiah" },
              ]}
            />
            <AdminField id="product-new-margin" label="Nilai margin" name="margin_value" type="number" min={0} step={1} required />
            <AdminField id="product-new-sort" label="Urutan tampil" name="sort_order" type="number" min={0} defaultValue={0} />
            <div className="flex items-end">
              <Button type="submit">Tambah produk</Button>
            </div>
          </form>
        )}
      </AdminPanel>

      {products.length === 0 ? (
        <p className="rounded-[var(--radius-panel)] border border-line bg-surface p-5 text-sm text-muted">
          Belum ada produk. Produk aktif akan tersedia pada halaman game.
        </p>
      ) : (
        <div className="space-y-4">
          {products.map((product) => (
            <AdminPanel
              key={product.id}
              title={`${product.game_name} / ${product.name}`}
              className="p-4 sm:p-6"
            >
              <form action={saveProduct} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <input type="hidden" name="id" value={product.id} />
                <AdminSelect
                  id={`product-${product.id}-game`}
                  label="Game"
                  name="game_id"
                  options={gameOptions}
                  defaultValue={product.game_id}
                  required
                />
                <AdminField id={`product-${product.id}-name`} label="Nama produk" name="name" defaultValue={product.name} required />
                <AdminField id={`product-${product.id}-sku`} label="SKU internal" name="sku" defaultValue={product.sku} required />
                <AdminField id={`product-${product.id}-supplier`} label="SKU supplier" name="supplier_sku" defaultValue={product.supplier_sku ?? ""} />
                <AdminField id={`product-${product.id}-base`} label="Harga modal (rupiah)" name="base_price" type="number" min={0} step={1} defaultValue={product.base_price} required />
                <AdminSelect
                  id={`product-${product.id}-margin-type`}
                  label="Jenis margin"
                  name="margin_type"
                  defaultValue={product.margin_type}
                  options={[
                    { value: "percent", label: "Persentase" },
                    { value: "flat", label: "Nominal rupiah" },
                  ]}
                />
                <AdminField id={`product-${product.id}-margin`} label="Nilai margin" name="margin_value" type="number" min={0} step={1} defaultValue={product.margin_value} required />
                <AdminField id={`product-${product.id}-sort`} label="Urutan tampil" name="sort_order" type="number" min={0} defaultValue={product.sort_order} />
                <div className="flex items-center text-sm text-muted">
                  Harga jual tersimpan: {formatIDR(product.sell_price)}
                </div>
                <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3">
                  <Button type="submit" size="sm">Simpan produk</Button>
                </div>
              </form>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <form action={toggleProduct}>
                  <input type="hidden" name="id" value={product.id} />
                  <Button type="submit" variant="ghost" size="sm">
                    {product.is_active ? "Nonaktifkan" : "Aktifkan"}
                  </Button>
                </form>
                <form action={deleteProduct}>
                  <input type="hidden" name="id" value={product.id} />
                  <ConfirmSubmit confirmation={`Hapus ${product.name}? Produk yang pernah dipesan tidak dapat dihapus.`}>
                    Hapus produk
                  </ConfirmSubmit>
                </form>
                <span className={product.is_active ? "text-sm text-success" : "text-sm text-muted"}>
                  {product.is_active ? "Aktif oleh admin" : "Nonaktif oleh admin"}
                </span>
                <span className={product.supplier_active ? "text-sm text-success" : "text-sm text-warning"}>
                  {product.supplier_active ? "Supplier tersedia" : "Tidak tersedia dari supplier"}
                </span>
                {product.synced_at ? (
                  <span className="text-xs text-muted">
                    Sinkron terakhir {formatDateTime(product.synced_at)}
                  </span>
                ) : null}
                {!gameNameById.has(product.game_id) ? (
                  <span className="text-xs text-warning">Game sudah tidak tersedia</span>
                ) : null}
              </div>
            </AdminPanel>
          ))}
        </div>
      )}
    </>
  );
}
