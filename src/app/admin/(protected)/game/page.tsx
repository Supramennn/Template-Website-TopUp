import {
  AdminField,
  AdminHeading,
  AdminNotice,
  AdminPanel,
  AdminSelect,
  AdminTextarea,
} from "@/components/admin/AdminUi";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { Button } from "@/components/ui/Button";
import {
  deleteGame,
  deleteGameField,
  saveGame,
  saveGameField,
  toggleGame,
} from "@/app/admin/actions";
import { getAdminGames } from "@/lib/admin/data";

export default async function AdminGamesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; result?: string }>;
}) {
  const [{ games, fields }, query] = await Promise.all([
    getAdminGames(),
    searchParams,
  ]);
  const fieldsByGame = new Map<string, typeof fields>();

  for (const field of fields) {
    const current = fieldsByGame.get(field.game_id) ?? [];
    current.push(field);
    fieldsByGame.set(field.game_id, current);
  }

  return (
    <>
      <AdminHeading
        title="Game dan data akun"
        description="Atur game yang tampil di toko serta field yang pelanggan isi saat checkout."
      />
      <AdminNotice error={query.error} result={query.result} />

      <AdminPanel title="Tambah game" className="mb-6">
        <form action={saveGame} className="grid gap-4 sm:grid-cols-2">
          <AdminField label="Nama game" name="name" required />
          <AdminField
            label="Slug"
            name="slug"
            required
            hint="Huruf kecil, angka, dan tanda hubung. Contoh: mobile-legends."
          />
          <AdminField label="Publisher" name="publisher" />
          <AdminField
            label="URL gambar"
            name="image_url"
            placeholder="/games/nama-game.svg"
          />
          <AdminField label="Urutan tampil" name="sort_order" type="number" min={0} defaultValue={0} />
          <AdminTextarea
            label="Deskripsi"
            name="description"
            rows={2}
          />
          <div className="sm:col-span-2">
            <Button type="submit">Tambah game</Button>
          </div>
        </form>
      </AdminPanel>

      {games.length === 0 ? (
        <p className="rounded-[var(--radius-panel)] border border-line bg-surface p-5 text-sm text-muted">
          Belum ada game. Tambahkan game untuk mulai menyiapkan katalog.
        </p>
      ) : (
        <div className="space-y-4">
          {games.map((game) => (
            <details
              key={game.id}
              className="group rounded-[var(--radius-panel)] border border-line bg-surface p-4 sm:p-6"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold marker:hidden">
                <span className="min-w-0">
                  {game.name}
                  <span className="ml-2 text-sm font-normal text-muted">
                    /{game.slug}
                  </span>
                </span>
                <span
                  className={
                    game.is_active
                      ? "shrink-0 text-sm text-success"
                      : "shrink-0 text-sm text-muted"
                  }
                >
                  {game.is_active ? "Aktif" : "Nonaktif"}
                </span>
              </summary>
              <div className="mt-6 border-t border-line pt-5">
                <form action={saveGame} className="grid gap-4 sm:grid-cols-2">
                  <input type="hidden" name="id" value={game.id} />
                  <AdminField id={`game-${game.id}-name`} label="Nama game" name="name" defaultValue={game.name} required />
                  <AdminField id={`game-${game.id}-slug`} label="Slug" name="slug" defaultValue={game.slug} required />
                  <AdminField id={`game-${game.id}-publisher`} label="Publisher" name="publisher" defaultValue={game.publisher ?? ""} />
                  <AdminField id={`game-${game.id}-image`} label="URL gambar" name="image_url" defaultValue={game.image_url ?? ""} />
                  <AdminField id={`game-${game.id}-sort`} label="Urutan tampil" name="sort_order" type="number" min={0} defaultValue={game.sort_order} />
                  <AdminTextarea id={`game-${game.id}-description`} label="Deskripsi" name="description" rows={2} defaultValue={game.description ?? ""} />
                  <div className="sm:col-span-2">
                    <Button type="submit" size="sm">Simpan game</Button>
                  </div>
                </form>
                <div className="mt-3 flex flex-wrap gap-2">
                    <form action={toggleGame}>
                      <input type="hidden" name="id" value={game.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        {game.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                    </form>
                    <form action={deleteGame}>
                      <input type="hidden" name="id" value={game.id} />
                      <ConfirmSubmit confirmation={`Hapus ${game.name}? Game dengan produk tidak dapat dihapus.`}>
                        Hapus game
                      </ConfirmSubmit>
                    </form>
                </div>

                <AdminPanel title="Field data akun" className="mt-6">
                  {fieldsByGame.get(game.id)?.length ? (
                    <div className="space-y-4">
                      {fieldsByGame.get(game.id)?.map((field) => (
                        <div key={field.id}>
                          <form
                            action={saveGameField}
                            className="grid gap-3 rounded border border-line p-4 sm:grid-cols-2 lg:grid-cols-4"
                          >
                            <input type="hidden" name="id" value={field.id} />
                            <input type="hidden" name="game_id" value={game.id} />
                            <AdminField id={`field-${field.id}-key`} label="Key" name="key" defaultValue={field.key} required />
                            <AdminField id={`field-${field.id}-label`} label="Label" name="label" defaultValue={field.label} required />
                            <AdminSelect
                              id={`field-${field.id}-type`}
                              label="Jenis input"
                              name="type"
                              defaultValue={field.type}
                              options={[
                                { value: "text", label: "Teks" },
                                { value: "number", label: "Angka" },
                                { value: "select", label: "Pilihan" },
                              ]}
                            />
                            <AdminField id={`field-${field.id}-regex`} label="Regex validasi" name="regex" defaultValue={field.regex ?? ""} />
                            <AdminField id={`field-${field.id}-order`} label="Urutan" name="sort_order" type="number" min={0} defaultValue={field.sort_order} />
                            <AdminTextarea
                              id={`field-${field.id}-options`}
                              label="Pilihan JSON"
                              name="options"
                              rows={2}
                              defaultValue={field.options ? JSON.stringify(field.options) : ""}
                              hint='Khusus jenis Pilihan, format: [{"label":"Asia","value":"asia"}].'
                            />
                            <label className="flex min-h-11 items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                name="required"
                                defaultChecked={field.required}
                                className="size-4 accent-[var(--primary)]"
                              />
                              Wajib diisi
                            </label>
                            <div className="flex flex-wrap items-end gap-2">
                              <Button type="submit" size="sm">Simpan field</Button>
                            </div>
                          </form>
                          <form action={deleteGameField} className="mt-2">
                            <input type="hidden" name="id" value={field.id} />
                            <ConfirmSubmit confirmation={`Hapus field ${field.label}?`}>
                              Hapus field
                            </ConfirmSubmit>
                          </form>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mb-4 text-sm text-muted">
                      Belum ada field akun. Tambahkan field agar pelanggan dapat mengisi data tujuan.
                    </p>
                  )}

                  <form action={saveGameField} className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-4">
                    <input type="hidden" name="game_id" value={game.id} />
                    <AdminField id={`new-field-${game.id}-key`} label="Key" name="key" required />
                    <AdminField id={`new-field-${game.id}-label`} label="Label" name="label" required />
                    <AdminSelect
                      id={`new-field-${game.id}-type`}
                      label="Jenis input"
                      name="type"
                      options={[
                        { value: "text", label: "Teks" },
                        { value: "number", label: "Angka" },
                        { value: "select", label: "Pilihan" },
                      ]}
                    />
                    <AdminField id={`new-field-${game.id}-regex`} label="Regex validasi" name="regex" />
                    <AdminField id={`new-field-${game.id}-order`} label="Urutan" name="sort_order" type="number" min={0} defaultValue={0} />
                    <AdminTextarea
                      id={`new-field-${game.id}-options`}
                      label="Pilihan JSON"
                      name="options"
                      rows={2}
                      hint='Khusus jenis Pilihan, format: [{"label":"Asia","value":"asia"}].'
                    />
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        name="required"
                        defaultChecked
                        className="size-4 accent-[var(--primary)]"
                      />
                      Wajib diisi
                    </label>
                    <div className="lg:col-span-4">
                      <Button type="submit" size="sm">Tambah field</Button>
                    </div>
                  </form>
                </AdminPanel>
              </div>
            </details>
          ))}
        </div>
      )}
    </>
  );
}
