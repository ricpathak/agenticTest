import { readFileSync } from 'node:fs';
import { join } from 'node:path';
export interface ProductConfig { productId: string; version: string; agents: {id:string; enabled:boolean; purpose:string}[] }
export function loadProduct(root: string, id: string): ProductConfig {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid product id');
  const cfg = JSON.parse(readFileSync(join(root, 'products', id, 'product.json'), 'utf8')) as ProductConfig;
  if (cfg.productId !== id || !Array.isArray(cfg.agents)) throw new Error('Invalid product manifest');
  return cfg;
}
