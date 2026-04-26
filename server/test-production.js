/**
 * CodeBattle — Production Smoke Test
 * Run: node test-production.js <BASE_URL>
 * Example: node test-production.js http://18.60.105.224
 */

const http = require('http');

const BASE = process.argv[2] || 'http://localhost';
let PASS = 0;
let FAIL = 0;

let csrfToken = '';
let globalCookies = {};

function request(method, path, body, additionalCookie) {
  return new Promise((resolve) => {
    const url = new URL(BASE + path);
    const options = {
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname,
      method,
      headers: {},
    };

    if (body) {
      const str = JSON.stringify(body);
      options.headers['Content-Type'] = 'application/json';
      options.headers['Content-Length'] = Buffer.byteLength(str);
    }
    
    // Compile cookies
    let cookieStr = Object.entries(globalCookies).map(([k, v]) => `${k}=${v}`).join('; ');
    if (additionalCookie) cookieStr = cookieStr ? `${cookieStr}; ${additionalCookie}` : additionalCookie;
    if (cookieStr) options.headers['Cookie'] = cookieStr;
    
    if (csrfToken && method !== 'GET') options.headers['x-csrf-token'] = csrfToken;

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch {}
        
        const setCookies = res.headers['set-cookie'] || [];
        setCookies.forEach(c => {
          const [keyVal] = c.split(';');
          const [key, ...valParts] = keyVal.split('=');
          globalCookies[key.trim()] = valParts.join('=');
        });

        // Extract CSRF token if returned
        if (json?.data?.csrfToken) csrfToken = json.data.csrfToken;

        resolve({ status: res.statusCode, body: json, headers: res.headers, cookie: setCookies.map(c => c.split(';')[0]).join('; ') });
      });
    });

    req.on('error', (err) => resolve({ status: 0, body: null, headers: {}, cookie: '', error: err.message }));
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function test(desc, method, path, body, cookie, expected) {
  const res = await request(method, path, body, cookie);
  if (res.status === expected) {
    console.log(`  \x1b[32m✅\x1b[0m [${res.status}] ${desc}`);
    PASS++;
  } else {
    console.log(`  \x1b[31m❌\x1b[0m [${res.status}] ${desc} (expected ${expected})`);
    FAIL++;
  }
  return res;
}

async function run() {
  console.log(`\n🔍 Production Smoke Test: ${BASE}\n`);

  // Health
  console.log('\x1b[33m--- Infrastructure ---\x1b[0m');
  const health = await test('Health check', 'GET', '/api/health', null, null, 200);
  
  if (health.body && health.body.data) {
    const d = health.body.data;
    console.log(`     Server: ${d.services?.server || 'unknown'}`);
    console.log(`     Database: ${d.services?.database || 'unknown'}`);
    console.log(`     Uptime: ${d.uptime || 'unknown'}`);
    console.log(`     Memory: ${d.memory?.used || 'unknown'}`);
  }

  // Frontend
  console.log('');
  console.log('\x1b[33m--- Frontend ---\x1b[0m');
  await test('Homepage loads', 'GET', '/', null, null, 200);

  // Auth flow
  console.log('');
  console.log('\x1b[33m--- Auth Flow ---\x1b[0m');
  
  await test('Get CSRF Token', 'GET', '/api/auth/csrf-token', null, null, 200);

  const ts = Date.now();
  const reg = await test('Register', 'POST', '/api/auth/register', {
    username: `smoketest${ts}`,
    email: `smoke${ts}@test.com`,
    password: 'testpass123',
    displayName: `Smoke Test ${ts}`,
  }, null, 201);

  const cookie = reg.cookie;

  await test('Get profile', 'GET', '/api/auth/me', null, cookie, 200);

  const login = await test('Login', 'POST', '/api/auth/login', {
    email: `smoke${ts}@test.com`,
    password: 'testpass123',
  }, null, 200);

  const loginCookie = login.cookie;

  // Contest flow
  console.log('');
  console.log('\x1b[33m--- Contest Flow ---\x1b[0m');

  const future = new Date(Date.now() + 86400000 * 3).toISOString();
  const contest = await test('Create contest', 'POST', '/api/contests', {
    title: `Smoke Test Contest ${ts}`,
    description: 'Automated production smoke test contest',
    startTime: future,
    duration: 120,
    visibility: 'public',
  }, loginCookie, 201);

  const contestId = contest.body?.data?.contest?._id;
  if (contestId) {
    console.log(`     Contest ID: ${contestId}`);

    await test('Get contest', 'GET', `/api/contests/${contestId}`, null, loginCookie, 200);
    await test('List contests', 'GET', '/api/contests', null, null, 200);

    // Add problem
    const prob = await test('Add problem', 'POST', `/api/problems/${contestId}`, {
      title: 'Smoke Test Problem',
      description: 'Automated test problem for production verification',
      constraints: 'N/A',
      sampleInputs: [{ input: '1', output: '1' }],
      points: 100,
      difficulty: 'easy',
    }, loginCookie, 201);

    if (prob.body?.data?.problem?._id) {
      console.log(`     Problem ID: ${prob.body.data.problem._id}`);
    }

    await test('Get problems', 'GET', `/api/problems/${contestId}`, null, loginCookie, 200);
    await test('Get leaderboard', 'GET', `/api/leaderboard/${contestId}`, null, null, 200);
  }

  // Security
  console.log('');
  console.log('\x1b[33m--- Security ---\x1b[0m');
  await test('No auth → 401', 'GET', '/api/auth/me', null, null, 401);
  await test('Wrong password → 401', 'POST', '/api/auth/login', {
    email: `smoke${ts}@test.com`, password: 'wrong'
  }, null, 401);
  await test('NoSQL injection → blocked', 'POST', '/api/auth/login', {
    email: { '$gt': '' }, password: 'x'
  }, null, 400);

  // Headers
  console.log('');
  console.log('\x1b[33m--- Security Headers ---\x1b[0m');
  const h = health.headers;
  const checks = [
    ['x-frame-options', 'SAMEORIGIN'],
    ['x-content-type-options', 'nosniff'],
    ['x-xss-protection', null],
    ['content-security-policy', null],
    ['referrer-policy', null],
  ];
  for (const [header, val] of checks) {
    if (h[header]) {
      console.log(`  \x1b[32m✅\x1b[0m ${header}: ${h[header].substring(0, 60)}`);
      PASS++;
    } else {
      console.log(`  \x1b[31m❌\x1b[0m ${header}: MISSING`);
      FAIL++;
    }
  }

  // Cookie flags
  console.log('');
  console.log('\x1b[33m--- Cookie Security ---\x1b[0m');
  const rawCookie = (reg.headers['set-cookie'] || []).join(' ');
  for (const flag of ['HttpOnly', 'SameSite', 'Path=/']) {
    const found = rawCookie.toLowerCase().includes(flag.toLowerCase());
    if (found) {
      console.log(`  \x1b[32m✅\x1b[0m ${flag}`);
      PASS++;
    } else {
      console.log(`  \x1b[31m❌\x1b[0m ${flag} — MISSING`);
      FAIL++;
    }
  }

  // Logout
  console.log('');
  console.log('\x1b[33m--- Cleanup ---\x1b[0m');
  await test('Logout', 'POST', '/api/auth/logout', {}, loginCookie, 200);

  // Results
  console.log('');
  console.log('================================================');
  console.log('  Production Smoke Test Results');
  console.log('================================================');
  console.log(`  \x1b[32mPassed: ${PASS}\x1b[0m`);
  console.log(`  \x1b[31mFailed: ${FAIL}\x1b[0m`);
  console.log(`  Total:  ${PASS + FAIL}`);
  console.log('================================================');
  console.log(FAIL === 0 ? '  \x1b[32m🎉 ALL PRODUCTION TESTS PASSED!\x1b[0m' : '  \x1b[31m⚠️  Some tests failed\x1b[0m');
  console.log('');

  process.exit(FAIL > 0 ? 1 : 0);
}

run();