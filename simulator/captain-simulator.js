import 'dotenv/config';

const api = (process.env.DEMO_API_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, '') + '/api/v1';
const center = (process.env.SERVICE_CENTER || '27.4924,77.6737').split(',').map(Number);
const password = 'DemoRide123!';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${api}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options?.headers } });
  const body = await response.json();
  if (!response.ok || !body.success) throw new Error(body.error?.message || `HTTP ${response.status} at ${path}`);
  return body.data;
}

const fleet = [];
try {
  for (let i = 1; i <= 25; i++) {
    const email = `demo.captain${String(i).padStart(2, '0')}@rapido.test`;
    const { token, user } = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (user.captainStatus !== 'APPROVED') throw new Error(`${email} is not approved; run npm run seed first`);
    const point = { lat: center[0] + Math.cos(i * 2 * Math.PI / 25) * 0.018, lng: center[1] + Math.sin(i * 2 * Math.PI / 25) * 0.018 };
    await request('/captains/status', { method: 'PATCH', token, body: JSON.stringify({ online: true, location: point }) });
    fleet.push({ token, index: i });
  }
  console.log(`Captain simulator online: ${fleet.length} captains. Ctrl+C stops the fleet.`);
  let tick = 0;
  while (true) {
    await Promise.all(fleet.map(({ token, index }) => {
      const angle = (tick / 120 + index * 2 * Math.PI / fleet.length) * 2 * Math.PI;
      const point = { lat: center[0] + Math.cos(angle) * 0.018, lng: center[1] + Math.sin(angle) * 0.018 };
      return request('/captains/location', { method: 'PATCH', token, body: JSON.stringify(point) });
    }));
    tick++;
    await sleep(5000);
  }
} catch (error) {
  const hint = error.message === 'Email or password is incorrect'
    ? ' Run npm run seed and make sure this terminal and the API server use the same server/.env MONGO_URI and port.'
    : '';
  console.error(`Captain simulator stopped: ${error.message}.${hint}`);
  process.exitCode = 1;
}
