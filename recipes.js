// Reproducible read-only category examples. This list does not restrict free-form prompts.
import { examples } from './src/examples.js'
const q = (queryParams) => ({ queryParams }),
  b = (body) => ({ body })
export const probes = [
  [
    'compute4',
    'Compute & Storage',
    'AI model provider inference throughput latency benchmark',
    'artificial-analysis/get_llm_providers_leaderboard',
    0.01,
    q({}),
  ],
  [
    'storagecost',
    'Compute & Storage',
    'convert public web page to markdown',
    'mrscraper/scrape/markdown',
    0.001,
    b({ url: 'https://developers.cloudflare.com/r2/pricing/' }),
  ],
  [
    'travel2',
    'Travel',
    'travel Google Flights search SFO to LAX',
    'serpapi/google/flights',
    0.015,
    q({
      departure_id: 'SFO',
      arrival_id: 'LAX',
      type: 2,
      outbound_date: '2027-01-15',
      currency: 'USD',
    }),
  ],
  [
    'compute2',
    'Compute & Storage',
    'cloud compute public GPU pricing hardware benchmarks',
    'artificial-analysis/get_cost_per_task',
    0.05,
    q({}),
  ],
  [
    'compute3',
    'Compute & Storage',
    'cloud compute list available instance types and pricing',
    'artificial-analysis/get_model_providers',
    0.01,
    q({ slug: 'gpt-4o' }),
  ],
  [
    'finance',
    'Finance',
    'finance stock price AAPL',
    'dataforseo/serp/google-finance-quote',
    0.002,
    b({ keyword: 'AAPL:NASDAQ', location_code: 2840, language_code: 'en' }),
  ],
  [
    'travel',
    'Travel',
    'travel Google Flights search SFO to LAX',
    'mrscraper/google/flights',
    0.001,
    b({ origin: 'SFO', destination: 'LAX', type: 'OW', date: '2027-01-15', country: 'us' }),
  ],
  [
    'news',
    'News',
    'news technology',
    'litescrape/google/news',
    0.00015,
    q({ q: 'space exploration', limit: 6, hl: 'en-US', gl: 'US' }),
  ],
  [
    'shop',
    'E-commerce',
    'ecommerce Amazon product search headphones',
    'litescrape/amazon/search',
    0.00015,
    q({ k: 'wireless headphones' }),
  ],
  [
    'social',
    'Social Media',
    'social media Reddit search posts',
    'litescrape/reddit/search',
    0.00015,
    q({ q: 'urban gardening', limit: 5 }),
  ],
  [
    'compute',
    'Compute & Storage',
    'compute and storage',
    'artificial-analysis/get_hardware_benchmarks',
    0.03,
    q({}),
  ],
  [
    'phone',
    'Phone & Messaging',
    'phone number validation country code',
    'api.kadec0.xyz/v1/phone-validate',
    0.02,
    q({ phone_number: '+14155550123', country_code: 'US' }),
  ],
  [
    'lead',
    'Lead Gen',
    'public company enrichment company name domain information',
    'datalegion/company/enrich/base',
    0.01,
    b({ domain: 'openai.com' }),
  ],
  [
    'web',
    'Web Tools',
    'convert public web page to markdown',
    'mrscraper/scrape/markdown',
    0.001,
    b({ url: 'https://example.com/' }),
  ],
  [
    'crypto',
    'Crypto & DeFi',
    'BTC price bitcoin quote',
    'defillama/coins/prices/current/{coins}',
    0.0003,
    { pathParams: { coins: 'coingecko:bitcoin' } },
  ],
  [
    'data',
    'Data',
    'world cities country population data',
    'censusdata.xyz/query',
    0.01,
    q({ q: 'What was the population of Seattle, WA in 2022?' }),
  ],
  [
    'search',
    'Search & SEO',
    'web search TinyFish free search',
    'tinyfish/free/search',
    0,
    q({ query: 'OpenUI generative UI documentation' }),
  ],
  [
    'ai',
    'Gen AI',
    'LLM generate code chat text prompt coding Claude Gemini',
    'litescrape/google/gemini',
    0.00015,
    q({ prompt: 'Return exactly the word VENDLY in uppercase.' }),
  ],
]

export const verified = { travel: 'travel2', compute: 'compute4' }
export function presetFor(prompt) {
  const pair = Object.entries(examples).find(([, values]) => values.slice(2).includes(prompt))
  if (!pair || pair[0] === 'ai') return null
  const [key, labels] = pair
  const [, category, query, tool, price, input] = probes.find(
    ([id]) => id === (verified[key] ?? key),
  )
  return {
    key,
    category,
    query,
    tool,
    price,
    input,
    title: prompt === labels[3] ? labels[1] : labels[0],
  }
}
