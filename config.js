const { getStore } = require('@netlify/blobs');

// Valores usados apenas se o admin ainda não configurou nada pelo painel.
const DEFAULTS = {
  nome_produto: 'O Imperialismo dos Estados Unidos: Do Brasil ao Mundo',
  preco: 15.0,
  nome_recebedor: 'José Wellington',
  pix_key: '14997548685',
  access_token: process.env.MP_ACCESS_TOKEN || '',
  public_key: process.env.MP_PUBLIC_KEY || '',
  webhook_secret: process.env.MP_WEBHOOK_SECRET || '',
};

function store() {
  return getStore('site-config');
}

async function getConfig() {
  const saved = await store().get('settings', { type: 'json' });
  return { ...DEFAULTS, ...(saved || {}) };
}

async function saveConfig(partial) {
  const current = await getConfig();
  const updated = { ...current, ...partial };
  await store().setJSON('settings', updated);
  return updated;
}

module.exports = { getConfig, saveConfig };
