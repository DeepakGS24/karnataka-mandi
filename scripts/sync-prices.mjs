import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY
);

const API_URL = 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';

function toIsoDate(ddmmyyyy) {
  if (!ddmmyyyy || !ddmmyyyy.includes('/')) return null;
  const [dd, mm, yyyy] = ddmmyyyy.split('/');
  return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
}

async function syncKarnatakaPrices() {
  const params = new URLSearchParams({
    'api-key': process.env.DATA_GOV_API_KEY,
    format: 'json',
    limit: '1000',
    'filters[state.keyword]': 'Karnataka',
  });

  console.log('Fetching Karnataka mandi rates from data.gov.in...');
  const response = await fetch(`${API_URL}?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }

  const data = await response.json();
  const records = data.records || [];
  console.log(`Fetched ${records.length} raw records.`);

  const uniqueRows = new Map();

  for (const item of records) {
    const priceDate = toIsoDate(item.arrival_date);
    const minPrice = Number(item.min_price);
    const maxPrice = Number(item.max_price);
    const modalPrice = Number(item.modal_price);

    if (!priceDate || Number.isNaN(modalPrice) || modalPrice <= 0) continue;

    const market = (item.market || 'Unknown').trim();
    const commodity = (item.commodity || 'Unknown').trim();
    const variety = (item.variety || 'Other').trim();
    const key = `${priceDate}|${market}|${commodity}|${variety}`;

    uniqueRows.set(key, {
      price_date: priceDate,
      district: (item.district || 'Unknown').trim(),
      market,
      commodity,
      variety,
      grade: (item.grade || 'FAQ').trim(),
      min_price: Number.isNaN(minPrice) ? modalPrice : minPrice,
      max_price: Number.isNaN(maxPrice) ? modalPrice : maxPrice,
      modal_price: modalPrice,
      unit: 'QUINTAL',
      fetched_at: new Date().toISOString(),
    });
  }

  const rowsToUpsert = Array.from(uniqueRows.values());

  if (rowsToUpsert.length === 0) {
    console.log('No valid rows returned today.');
    return;
  }

  const { error } = await supabase
    .from('mandi_prices')
    .upsert(rowsToUpsert, {
      onConflict: 'price_date,market,commodity,variety',
    });

  if (error) {
    throw new Error(`Supabase upsert failed: ${error.message}`);
  }

  console.log(`Saved ${rowsToUpsert.length} Karnataka mandi rows to Supabase.`);

  // Update the wholesale_markets directory with active Karnataka APMCs
  const { data: existingMarkets } = await supabase
    .from('wholesale_markets')
    .select('district, market, commodities');

  const existingMap = new Map(
    (existingMarkets || []).map((m) => [
      `${m.district}|${m.market}`,
      new Set(m.commodities || []),
    ])
  );

  const marketMap = new Map();
  for (const row of rowsToUpsert) {
    const key = `${row.district}|${row.market}`;
    if (!marketMap.has(key)) {
      marketMap.set(key, {
        district: row.district,
        market: row.market,
        state: 'Karnataka',
        market_type: 'Primary Wholesale Market (APMC)',
        commoditiesSet: new Set(existingMap.get(key) || []),
        last_auction_date: row.price_date,
      });
    }
    const entry = marketMap.get(key);
    entry.commoditiesSet.add(row.commodity);
    if (row.price_date > entry.last_auction_date) {
      entry.last_auction_date = row.price_date;
    }
  }

  const marketsToUpsert = Array.from(marketMap.values()).map(
    ({ commoditiesSet, ...rest }) => ({
      ...rest,
      commodities: Array.from(commoditiesSet).sort(),
      updated_at: new Date().toISOString(),
    })
  );

  const { error: marketError } = await supabase
    .from('wholesale_markets')
    .upsert(marketsToUpsert, { onConflict: 'district,market' });

  if (marketError) {
    throw new Error(`Wholesale markets upsert failed: ${marketError.message}`);
  }

  console.log(`Updated ${marketsToUpsert.length} Karnataka wholesale markets in Supabase.`);

  // Prune mandi_prices rows older than 8 days to stay within storage limits
  const pruneDate = new Date();
  pruneDate.setDate(pruneDate.getDate() - 8);
  const pruneCutoff = pruneDate.toISOString().slice(0, 10);

  const { error: pruneError, count: pruneCount } = await supabase
    .from('mandi_prices')
    .delete({ count: 'exact' })
    .lt('price_date', pruneCutoff);

  if (pruneError) {
    // Non-fatal: log but don't abort
    console.warn(`Warning: Failed to prune old price rows: ${pruneError.message}`);
  } else {
    console.log(`Pruned ${pruneCount ?? 0} price rows older than ${pruneCutoff}.`);
  }
}

syncKarnatakaPrices().catch((err) => {
  console.error(err);
  process.exit(1);
});