import type { GameField } from "@/lib/game-fields";

export interface Game {
  id: string;
  slug: string;
  name: string;
  publisher: string | null;
  image_url: string | null;
  description: string | null;
  sort_order: number;
}

export interface Product {
  id: string;
  game_id: string;
  name: string;
  sku: string;
  supplier_sku: string | null;
  base_price: number;
  margin_type: "percent" | "flat";
  margin_value: number;
  sell_price: number;
  is_active: boolean;
  supplier_active: boolean;
  sort_order: number;
}

export interface GameDetail {
  game: Game;
  fields: GameField[];
  products: Product[];
}
