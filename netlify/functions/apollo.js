/* 1111h: only signed-in Eclipse team members may use this (Supabase token checked with is_allowed). The URL and anon key are the public ones from index.html. */
const SB_URL = 'https://nufzfyifftrgypphrnlo.supabase.co';
const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im51ZnpmeWlmZnRyZ3lwcGhybmxvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMwMjA4NzMsImV4cCI6MjEwODU5Njg3M30.zMx1Q1eGOXD7rjll6DU2l6qrafid3f-9AVUpUzzjOV8';
const allowed = async (auth) => {
  const tok = (auth || '').replace(/^Bearer\s+/i, '');
  if (!tok) return false;
  try {
    const r = await fetch(SB_URL + '/rest/v1/rpc/is_allowed', { method: 'POST', headers: { apikey: SB_ANON, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: '{}' });
    return r.ok && (await r.json()) === true;
  } catch (e) { return false; }
};
exports.handler = async (event) => {
  const origin = (event.headers && (event.headers.origin || event.headers.Origin)) || '';
  const okOrigin = /^https:\/\/([a-z0-9-]+--)?saracramsay-os\.netlify\.app$/.test(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin);
  const headers = {
    'Access-Control-Allow-Origin': okOrigin ? origin : 'https://saracramsay-os.netlify.app',
    'Vary': 'Origin',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  if (!(await allowed(event.headers && (event.headers.authorization || event.headers.Authorization)))) return { statusCode: 401, headers, body: JSON.stringify({ error: 'Sign in to Eclipse to use Apollo.' }) };

  try {
    const { action, data, apiKey } = JSON.parse(event.body);
    if (!apiKey) return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing API key. Set it in Settings.' }) };

    const endpoints = {
      sequences: 'https://api.apollo.io/api/v1/emailer_campaigns/search',
      steps: 'https://api.apollo.io/api/v1/emailer_steps/search',
      contacts: 'https://api.apollo.io/api/v1/contacts/search',
      sequenceContacts: 'https://api.apollo.io/api/v1/emailer_campaigns/CAMPAIGN_ID/contacts',
      messages: 'https://api.apollo.io/api/v1/emailer_messages/search',
      contactStages: 'https://api.apollo.io/api/v1/contact_stages',
    };

    let endpoint = endpoints[action];
    if (!endpoint) return { statusCode: 400, headers, body: JSON.stringify({ error: 'Unknown action: ' + action }) };

    // For sequenceContacts, replace CAMPAIGN_ID with the actual ID
    if (action === 'sequenceContacts' && data.campaign_id) {
      endpoint = endpoint.replace('CAMPAIGN_ID', data.campaign_id);
      delete data.campaign_id;
    }

    const method = (action === 'sequenceContacts' || action === 'messages' || action === 'contactStages') ? 'GET' : 'POST';
    if (method === 'GET' && data) {
      const qs = new URLSearchParams();
      Object.entries(data).forEach(([k, v]) => {
        if (Array.isArray(v)) v.forEach(x => qs.append(k + '[]', x));
        else if (v !== undefined && v !== null) qs.append(k, v);
      });
      const q = qs.toString();
      if (q) endpoint += (endpoint.includes('?') ? '&' : '?') + q;
    }
    const fetchOpts = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
    };
    if (method === 'POST') fetchOpts.body = JSON.stringify(data || {});

    const resp = await fetch(endpoint, fetchOpts);
    const body = await resp.text();
    return { statusCode: resp.status, headers, body };
  } catch (e) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: e.message }) };
  }
};
