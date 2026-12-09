#!/usr/bin/env node
/* Race proof: two riders POST /rides for the same free captain at the same instant.
   Pass condition: exactly one ride becomes ACCEPTED and the other never shares that captain. */
const API = (process.env.API_URL || 'http://localhost:5000').replace(/\/$/, '') + '/api/v1';

async function call(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json?.error?.message || `HTTP ${res.status}`), { code: json?.error?.code });
  return json.data;
}
const login = (email, password) => call('/auth/login', { method: 'POST', body: { email, password } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const captainLogin = await login('captain2@demo.com', 'Captain@123');
  const captainId = captainLogin.captain.id;
  const ct = captainLogin.token;
  await call('/captains/me/status', { method: 'PATCH', token: ct, body: { status: 'ONLINE' } });

  const [r1, r2] = await Promise.all([login('rider2@demo.com', 'Rider@123'), login('rider3@demo.com', 'Rider@123')]);
  const mkRide = async (r, n, latOff) => {
    const est = await call('/fares/estimate', {
      method: 'POST',
      token: r.token,
      body: {
        pickup: { address: `Race pickup ${n}`, lat: 27.4924 + latOff, lng: 77.6737 },
        drop: { address: `Race drop ${n}`, lat: 27.503, lng: 77.681 },
        paymentMethod: 'CASH',
      },
    });
    return call('/rides', { method: 'POST', token: r.token, body: { estimateId: est.estimateId, paymentMethod: 'CASH' } });
  };

  const [rideA, rideB] = await Promise.all([mkRide(r1, 'A', 0.0005), mkRide(r2, 'B', -0.0005)]);
  console.log(`rides: A=${rideA.id} B=${rideB.id}`);
  await sleep(15000);

  // Both riders try to accept at the same instant through the captain API.
  const attempts = await Promise.allSettled([
    call(`/rides/${rideA.id}/accept`, { method: 'POST', token: ct }),
    call(`/rides/${rideB.id}/accept`, { method: 'POST', token: ct }),
  ]);
  const a = await call(`/rides/${rideA.id}`, { token: r1.token }).catch(() => null);
  const b = await call(`/rides/${rideB.id}`, { token: r2.token }).catch(() => null);
  const results = [a, b].filter(Boolean).map((r) => ({ id: r.id, status: r.status, captainId: r.captainId || null }));
  console.table(results);

  const accepted = results.filter((r) => r.status === 'ACCEPTED');
  const sameCaptain = results.length === 2 && results[0].captainId && results[0].captainId === results[1].captainId;
  const fulfilled = attempts.filter((x) => x.status === 'fulfilled').length;
  console.log(`accept calls fulfilled: ${fulfilled} / 2, accepted rides: ${accepted.length}`);

  const pass = accepted.length === 1 && !sameCaptain;
  console.log(pass ? 'RACE PASS: exactly one ride got the captain' : 'RACE FAIL');
  process.exit(pass ? 0 : 1);
}

main().catch((err) => {
  console.error('RACE ERROR:', err.message);
  process.exit(1);
});
