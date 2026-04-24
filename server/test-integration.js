/**
 * CodeBattle Integration Test Script
 * Run: node test-integration.js
 *
 * Make sure:
 *  1. Server is running on port 5000
 *  2. Database is clean (drop codebattle db first)
 */

const http = require('http');

// ============================
// CONFIG
// ============================
const BASE_URL = 'http://localhost:5000';
const API = `${BASE_URL}/api`;

let PASS = 0;
let FAIL = 0;
const cookies = { user1: '', user2: '' };

// Store IDs extracted during tests
const ids = {
  contestId: '',
  privateContestId: '',
  inviteCode: '',
  problemAId: '',
  problemBId: '',
};

// ============================
// HTTP HELPER (no dependencies)
// ============================
function request(method, path, body, cookieKey) {
  return new Promise((resolve) => {
    const url = new URL(API + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {},
    };

    // Set content type for POST/PUT
    if (body && (method === 'POST' || method === 'PUT' || method === 'DELETE')) {
      const bodyStr = typeof body === 'string' ? body : JSON.stringify(body);
      options.headers['Content-Type'] = 'application/json';
      options.headers['Content-Length'] = Buffer.byteLength(bodyStr);
    }

    // Attach cookies
    if (cookieKey && cookies[cookieKey]) {
      options.headers['Cookie'] = cookies[cookieKey];
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        // Save cookies from Set-Cookie header
        const setCookies = res.headers['set-cookie'];
        if (setCookies && cookieKey) {
          // Extract all cookie key=value pairs
          const parsed = setCookies
            .map((c) => c.split(';')[0])
            .join('; ');
          cookies[cookieKey] = parsed;
        }

        let json = null;
        try {
          json = JSON.parse(data);
        } catch {
          // Not JSON
        }

        resolve({
          status: res.statusCode,
          body: json,
          raw: data,
          headers: res.headers,
        });
      });
    });

    req.on('error', (err) => {
      resolve({ status: 0, body: null, raw: err.message, headers: {} });
    });

    // Write body
    if (body && (method === 'POST' || method === 'PUT' || method === 'DELETE')) {
      const bodyStr = typeof body === 'string' ? body : JSON.stringify(body);
      req.write(bodyStr);
    }

    req.end();
  });
}

// ============================
// TEST HELPER
// ============================
async function test(description, method, path, body, cookieKey, expectedStatus) {
  const res = await request(method, path, body, cookieKey);

  if (res.status === expectedStatus) {
    console.log(`  \x1b[32m✅ PASS\x1b[0m [${res.status}] ${description}`);
    PASS++;
  } else {
    const preview = res.raw ? res.raw.substring(0, 150) : 'No response';
    console.log(`  \x1b[31m❌ FAIL\x1b[0m [${res.status}] ${description} (expected ${expectedStatus})`);
    console.log(`         ${preview}`);
    FAIL++;
  }

  return res;
}

// ============================
// GENERATE FUTURE DATE
// ============================
function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString();
}

// ============================
// MAIN TEST SUITE
// ============================
async function runTests() {
  console.log('');
  console.log('================================================');
  console.log('  CodeBattle Integration Tests (Node.js)');
  console.log('================================================');
  console.log('');

  // ──────────────────────────────
  // HEALTH CHECK
  // ──────────────────────────────
  console.log('\x1b[33m--- Health Check ---\x1b[0m');
  await test('Health check', 'GET', '/health', null, null, 200);

  // ──────────────────────────────
  // AUTH: REGISTER
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Auth: Register ---\x1b[0m');

  await test(
    'Register User 1',
    'POST', '/auth/register',
    {
      username: 'testuser1',
      email: 'test1@test.com',
      password: 'password123',
      displayName: 'Test User 1',
    },
    'user1',
    201
  );

  await test(
    'Register User 2',
    'POST', '/auth/register',
    {
      username: 'testuser2',
      email: 'test2@test.com',
      password: 'password123',
      displayName: 'Test User 2',
    },
    'user2',
    201
  );

  await test(
    'Register duplicate email → 409',
    'POST', '/auth/register',
    {
      username: 'testuser3',
      email: 'test1@test.com',
      password: 'password123',
      displayName: 'Test 3',
    },
    null,
    409
  );

  await test(
    'Register short password → 400',
    'POST', '/auth/register',
    {
      username: 'testuser4',
      email: 'test4@test.com',
      password: '123',
      displayName: 'Test 4',
    },
    null,
    400
  );

  // ──────────────────────────────
  // AUTH: LOGIN
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Auth: Login ---\x1b[0m');

  const loginUser1Res = await test(
    'Login User 1',
    'POST', '/auth/login',
    { email: 'test1@test.com', password: 'password123' },
    'user1',
    200
  );

  // Save raw Set-Cookie headers for the cookie flag security test later
  const savedSetCookie = loginUser1Res.headers['set-cookie'] || [];

  await test(
    'Login User 2',
    'POST', '/auth/login',
    { email: 'test2@test.com', password: 'password123' },
    'user2',
    200
  );

  await test(
    'Login wrong password → 401',
    'POST', '/auth/login',
    { email: 'test1@test.com', password: 'wrongpassword' },
    null,
    401
  );

  await test(
    'Login non-existent email → 401',
    'POST', '/auth/login',
    { email: 'noone@test.com', password: 'password123' },
    null,
    401
  );

  // ──────────────────────────────
  // AUTH: ME
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Auth: Profile ---\x1b[0m');

  await test('Get User 1 profile', 'GET', '/auth/me', null, 'user1', 200);
  await test('Get profile without auth → 401', 'GET', '/auth/me', null, null, 401);

  // ──────────────────────────────
  // CONTESTS: CREATE
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Contests: Create ---\x1b[0m');

  const startTime = futureDate(2);

  let res = await test(
    'Create public contest',
    'POST', '/contests',
    {
      title: 'Integration Test Contest',
      description: 'A test contest for integration testing purposes',
      startTime: startTime,
      duration: 120,
      visibility: 'public',
    },
    'user1',
    201
  );

  // Extract contest ID
  if (res.body && res.body.data && res.body.data.contest) {
    ids.contestId = res.body.data.contest._id;
    console.log(`         Contest ID: ${ids.contestId}`);
  } else {
    console.log('         ⚠️  Could not extract contest ID');
  }

  res = await test(
    'Create private contest',
    'POST', '/contests',
    {
      title: 'Private Test Contest',
      description: 'A private test contest for testing invite codes',
      startTime: startTime,
      duration: 60,
      visibility: 'private',
    },
    'user1',
    201
  );

  // Extract private contest ID and invite code
  if (res.body && res.body.data && res.body.data.contest) {
    ids.privateContestId = res.body.data.contest._id;
    ids.inviteCode = res.body.data.contest.inviteCode || '';
    console.log(`         Private Contest ID: ${ids.privateContestId}`);
    console.log(`         Invite Code: ${ids.inviteCode}`);
  }

  await test(
    'Create contest without auth → 401',
    'POST', '/contests',
    {
      title: 'Fail',
      description: 'Should fail without authentication token',
      startTime: '2026-12-01T00:00:00.000Z',
      duration: 60,
      visibility: 'public',
    },
    null,
    401
  );

  // ──────────────────────────────
  // CONTESTS: READ
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Contests: Read ---\x1b[0m');

  await test('List all contests', 'GET', '/contests', null, null, 200);

  if (ids.contestId) {
    await test('Get contest by ID', 'GET', `/contests/${ids.contestId}`, null, 'user1', 200);
  }

  await test(
    'Get non-existent contest → 404',
    'GET', '/contests/000000000000000000000000',
    null, 'user1', 404
  );

  await test('Get my contests', 'GET', '/contests/my/all', null, 'user1', 200);

  // ──────────────────────────────
  // PROBLEMS: CREATE
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Problems: Create ---\x1b[0m');

  if (ids.contestId) {
    res = await test(
      'Add Problem A (easy)',
      'POST', `/problems/${ids.contestId}`,
      {
        title: 'Two Sum',
        description: 'Given an array of integers nums and an integer target, return indices of two numbers that add up to target.',
        constraints: '2 <= nums.length <= 10^4',
        sampleInputs: [
          {
            input: 'nums = [2,7,11,15], target = 9',
            output: '[0,1]',
            explanation: 'nums[0] + nums[1] = 9',
          },
        ],
        points: 250,
        difficulty: 'easy',
      },
      'user1',
      201
    );

    if (res.body && res.body.data && res.body.data.problem) {
      ids.problemAId = res.body.data.problem._id;
      console.log(`         Problem A ID: ${ids.problemAId}`);
    }

    res = await test(
      'Add Problem B (medium)',
      'POST', `/problems/${ids.contestId}`,
      {
        title: 'Matrix Rotation',
        description: 'You are given an n x n matrix. Rotate the matrix 90 degrees clockwise. Do it in-place.',
        constraints: '1 <= n <= 1000',
        sampleInputs: [
          {
            input: '3\n1 2 3\n4 5 6\n7 8 9',
            output: '7 4 1\n8 5 2\n9 6 3',
          },
        ],
        points: 500,
        difficulty: 'medium',
      },
      'user1',
      201
    );

    if (res.body && res.body.data && res.body.data.problem) {
      ids.problemBId = res.body.data.problem._id;
      console.log(`         Problem B ID: ${ids.problemBId}`);
    }

    res = await test(
      'Add Problem C (hard)',
      'POST', `/problems/${ids.contestId}`,
      {
        title: 'Graph Cycles Detection',
        description: 'Given a directed graph with n nodes and m edges, determine if the graph contains a cycle. Output Yes or No.',
        constraints: '1 <= n <= 100000\n1 <= m <= 200000',
        sampleInputs: [
          {
            input: '4 4\n1 2\n2 3\n3 4\n4 2',
            output: 'Yes',
          },
        ],
        points: 750,
        difficulty: 'hard',
      },
      'user1',
      201
    );

    await test(
      'Add problem by non-creator → 403',
      'POST', `/problems/${ids.contestId}`,
      {
        title: 'Fail',
        description: 'This should fail because user2 is not the creator',
        sampleInputs: [{ input: '1', output: '1' }],
        points: 100,
        difficulty: 'easy',
      },
      'user2',
      403
    );
  } else {
    console.log('  ⚠️  Skipping problem tests — no contest ID');
  }

  // ──────────────────────────────
  // PROBLEMS: READ
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Problems: Read ---\x1b[0m');

  if (ids.contestId) {
    await test(
      'Get all problems (creator)',
      'GET', `/problems/${ids.contestId}`,
      null, 'user1', 200
    );

    if (ids.problemAId) {
      await test(
        'Get single problem',
        'GET', `/problems/${ids.contestId}/${ids.problemAId}`,
        null, 'user1', 200
      );
    }
  }

  // ──────────────────────────────
  // REGISTRATION
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Registration ---\x1b[0m');

  if (ids.contestId) {
    await test(
      'User 2 register for public contest',
      'POST', `/contests/${ids.contestId}/register`,
      {},
      'user2',
      201
    );

    await test(
      'User 2 register again (duplicate) → 409',
      'POST', `/contests/${ids.contestId}/register`,
      {},
      'user2',
      409
    );

    await test(
      'Get participants',
      'GET', `/contests/${ids.contestId}/participants`,
      null, 'user1', 200
    );
  }

  // Private contest join
  if (ids.inviteCode) {
    await test(
      'User 2 join private via invite code',
      'POST', '/contests/join-private',
      { inviteCode: ids.inviteCode },
      'user2',
      201
    );

    await test(
      'Join with wrong invite code → 404',
      'POST', '/contests/join-private',
      { inviteCode: 'WRONGCODE' },
      'user1',
      404
    );
  } else {
    console.log('  ⚠️  Skipping private join tests — no invite code');
  }

  // ──────────────────────────────
  // LEADERBOARD
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Leaderboard ---\x1b[0m');

  if (ids.contestId) {
    await test(
      'Get leaderboard',
      'GET', `/leaderboard/${ids.contestId}`,
      null, null, 200
    );
  }

  // ──────────────────────────────
  // ADMIN
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Admin ---\x1b[0m');

  if (ids.contestId) {
    await test(
      'Get admin stats (creator)',
      'GET', `/admin/${ids.contestId}/stats`,
      null, 'user1', 200
    );

    await test(
      'Get admin users (creator)',
      'GET', `/admin/${ids.contestId}/users`,
      null, 'user1', 200
    );

    await test(
      'Get admin activity (creator)',
      'GET', `/admin/${ids.contestId}/activity`,
      null, 'user1', 200
    );

    await test(
      'Get admin stats (non-creator) → 403',
      'GET', `/admin/${ids.contestId}/stats`,
      null, 'user2', 403
    );
  }

  // ──────────────────────────────
  // PROCTORING
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Proctoring ---\x1b[0m');

  if (ids.contestId) {
    await test(
      'Log warning',
      'POST', '/proctoring/warning',
      { contestId: ids.contestId, violationType: 'tab_switch' },
      'user2',
      200
    );
  }

  // ──────────────────────────────
  // ERROR HANDLING
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Error Handling ---\x1b[0m');

  await test('404 route', 'GET', '/nonexistent', null, null, 404);

  // ──────────────────────────────
  // AUTH: LOGOUT
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Auth: Logout ---\x1b[0m');

  await test('Logout User 1', 'POST', '/auth/logout', {}, 'user1', 200);

  // Clear cookies to simulate logged-out state
  cookies.user1 = '';

  await test('Access after logout → 401', 'GET', '/auth/me', null, 'user1', 401);

  // ──────────────────────────────
  // SECURITY: XSS
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Security: XSS ---\x1b[0m');

  // Re-login user1 for security tests
  await request('POST', '/auth/login',
    { email: 'test1@test.com', password: 'password123' },
    'user1'
  );

  res = await test(
    'XSS in contest title → should be stripped',
    'POST', '/contests',
    {
      title: '<script>alert("xss")</script>Test Contest',
      description: 'Testing XSS prevention in contest descriptions',
      startTime: futureDate(5),
      duration: 60,
      visibility: 'public',
    },
    'user1',
    201
  );

  if (res.body && res.body.data && res.body.data.contest) {
    const title = res.body.data.contest.title;
    if (title.includes('<script>')) {
      console.log('  \x1b[31m⚠️  WARNING: XSS not stripped from title!\x1b[0m');
    } else {
      console.log('  \x1b[32m🛡️  XSS stripped from title correctly\x1b[0m');
    }
  }

  // ──────────────────────────────
  // SECURITY: NoSQL INJECTION
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Security: NoSQL Injection ---\x1b[0m');

  await test(
    'NoSQL injection in login → should reject',
    'POST', '/auth/login',
    { email: { '$gt': '' }, password: 'anything' },
    null,
    400  // Should be 400 (validation) or 401, NOT 200
  );

  // ──────────────────────────────
  // SECURITY: HEADERS
  // ──────────────────────────────
  console.log('');
  console.log('\x1b[33m--- Security: Headers ---\x1b[0m');

  const healthRes = await request('GET', '/health', null, null);
  const h = healthRes.headers;

  const headerChecks = [
    ['x-content-type-options', 'nosniff'],
    ['x-frame-options', 'SAMEORIGIN'],
    ['x-xss-protection', null],  // Just check existence
  ];

  for (const [header, expectedValue] of headerChecks) {
    const actual = h[header];
    if (actual) {
      if (expectedValue && !actual.includes(expectedValue)) {
        console.log(`  \x1b[31m❌\x1b[0m ${header}: ${actual} (expected ${expectedValue})`);
        FAIL++;
      } else {
        console.log(`  \x1b[32m✅\x1b[0m ${header}: ${actual}`);
        PASS++;
      }
    } else {
      console.log(`  \x1b[31m❌\x1b[0m ${header}: MISSING`);
      FAIL++;
    }
  }

  // Check cookie flags (using saved headers from earlier Login User 1 test)
  console.log('');
  console.log('\x1b[33m--- Security: Cookie Flags ---\x1b[0m');

  console.log('  🔍 Raw Set-Cookie:', JSON.stringify(savedSetCookie));
  const cookieHeader = savedSetCookie.join(' ').toLowerCase();

  const cookieChecks = [
    ['HttpOnly', cookieHeader.includes('httponly')],
    ['SameSite', cookieHeader.includes('samesite')],
    ['Path=/', cookieHeader.includes('path=/')],
  ];

  for (const [flag, present] of cookieChecks) {
    if (present) {
      console.log(`  \x1b[32m✅\x1b[0m Cookie flag: ${flag}`);
      PASS++;
    } else {
      console.log(`  \x1b[31m❌\x1b[0m Cookie flag: ${flag} — MISSING`);
      FAIL++;
    }
  }

  // ──────────────────────────────
  // RESULTS
  // ──────────────────────────────
  console.log('');
  console.log('================================================');
  console.log('  Test Results');
  console.log('================================================');
  console.log(`  \x1b[32mPassed: ${PASS}\x1b[0m`);
  console.log(`  \x1b[31mFailed: ${FAIL}\x1b[0m`);
  console.log(`  Total:  ${PASS + FAIL}`);
  console.log('================================================');

  if (FAIL === 0) {
    console.log('  \x1b[32m🎉 ALL TESTS PASSED!\x1b[0m');
  } else {
    console.log('  \x1b[31m⚠️  Some tests failed. Check above.\x1b[0m');
  }
  console.log('');

  process.exit(FAIL > 0 ? 1 : 0);
}

// RUN
runTests().catch((err) => {
  console.error('Test runner crashed:', err);
  process.exit(1);
});