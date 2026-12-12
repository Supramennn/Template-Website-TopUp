import "server-only";

import { cache } from "react";

import { parseGameFieldOptions, type GameField } from "@/lib/game-fields";
import type { Game, GameDetail, Product } from "@/lib/catalog/types";
import { getPublicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type { Game, GameDetail, Product } from "@/lib/catalog/types";

const GAME_COLUMNS =
  "id, slug, name, publisher, image_url, description, sort_order";

const PRODUCT_COLUMNS =
  "id, game_id, name, sku, supplier_sku, base_price, margin_type, margin_value, sell_price, is_active, supplier_active, sort_order";

const FIELD_COLUMNS =
  "id, game_id, key, label, type, required, regex, options, sort_order";

function sortByOrder<T extends { sort_order: number; name?: string }>(
  items: T[],
) {
  return [...items].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return (a.name ?? "").localeCompare(b.name ?? "", "id");
  });
}

export async function getActiveGames(): Promise<Game[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const { data, error } = await getPublicClient()
      .from("games")
      .select(GAME_COLUMNS)
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw error;
    return (data ?? []) as Game[];
  } catch (error) {
    console.error("Gagal membaca katalog game.", error);
    return [];
  }
}

export async function loadGameDetail(
  slug: string,
): Promise<GameDetail | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const { data, error } = await getPublicClient()
      .from("games")
      .select(
        `${GAME_COLUMNS}, game_fields (${FIELD_COLUMNS}), products (${PRODUCT_COLUMNS})`,
      )
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    const rows = data as unknown as Game & {
      game_fields: Array<Omit<GameField, "options"> & { options: unknown }>;
      products: Product[];
    };

    return {
      game: {
        id: rows.id,
        slug: rows.slug,
        name: rows.name,
        publisher: rows.publisher,
        image_url: rows.image_url,
        description: rows.description,
        sort_order: rows.sort_order,
      },
      fields: sortByOrder(
        (rows.game_fields ?? []).map((field) => ({
          id: field.id,
          game_id: field.game_id,
          key: field.key,
          label: field.label,
          type: field.type,
          required: field.required,
          regex: field.regex,
          options: parseGameFieldOptions(field.options),
          sort_order: field.sort_order,
        })),
      ),
      products: sortByOrder(rows.products ?? []).sort((a, b) => {
        if (a.is_active === b.is_active) return 0;
        return a.is_active ? -1 : 1;
      }),
    };
  } catch (error) {
    console.error("Gagal membaca detail game.", error);
    return null;
  }
}

export const getGameDetail = cache(loadGameDetail);

export async function getActiveGameSlugs() {
  if (!isSupabaseConfigured()) return [];

  try {
    const { data, error } = await getPublicClient()
      .from("games")
      .select("slug")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error) throw error;
    return (data ?? []).map((game) => ({ slug: game.slug as string }));
  } catch {
    return [];
  }
}
