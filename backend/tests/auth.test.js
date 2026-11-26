import request from 'supertest';
import os from 'node:os';
import path from 'node:path';
import { rm } from 'node:fs/promises';
import jwt from 'jsonwebtoken';
import { TEST_ADMIN_PASSWORD, TEST_ADMIN_USERNAME } from './setup/testEnv.js';
import {
  authHeader,
  expiredToken,
  noneAlgorithmToken,
  tamperedToken,
  validToken,
  wrongSecretToken,
} from './helpers/authHelper.js';

const overridesPath = path.join(os.tmpdir(), `campuswatt-auth-${process.pid}.json`);
const INVALID_LOGIN = 'Invalid username or password';
let app;
let ipCounter = 0;

// Helpers
function freshIp() {
  ipCounter += 1;
  return `10.0.0.${ipCounter}`;
}

function login(body, ip = freshIp()) {
  return request(app).post('/api/auth/login').set('X-Forwarded-For', ip).send(body);
}

const building = (code) => ({ code, name: 'Auth Hall', floors: 2, thresholdKwhPerHour: 20 });
const room = (code) => ({ code, name: 'Auth Lab', buildingId: 'bld-bus', floor: 1, type: 'lab', areaM2: 50, baselineKw: 2 });
const schedule = (startHour) => ({ roomId: 'room-bus-120', dayOfWeek: 6, startHour, endHour: startHour + 1, courseName: 'Auth Class' });

const WRITE_ROUTES = [
  { name: 'POST /api/buildings', method: 'post', url: '/api/buildings', body: building('AUTH1') },
  { name: 'PUT /api/buildings/:id', method: 'put', url: '/api/buildings/bld-eng', body: building('ENG') },
  { name: 'DELETE /api/buildings/:id', method: 'delete', url: '/api/buildings/bld-eng' },
  { name: 'DELETE /api/buildings/:id?cascade=true', method: 'delete', url: '/api/buildings/bld-eng?cascade=true' },
  { name: 'POST /api/rooms', method: 'post', url: '/api/rooms', body: room('AUTH-1') },
  { name: 'PUT /api/rooms/:id', method: 'put', url: '/api/rooms/room-bus-120', body: room('BUS-120') },
  { name: 'DELETE /api/rooms/:id', method: 'delete', url: '/api/rooms/room-bus-120' },
  { name: 'POST /api/schedules', method: 'post', url: '/api/schedules', body: schedule(20) },
  { name: 'PUT /api/schedules/:id', method: 'put', url: '/api/schedules/sch-missing', body: schedule(20) },
  { name: 'DELETE /api/schedules/:id', method: 'delete', url: '/api/schedules/sch-missing' },
];

const BAD_TOKENS = [
  { name: 'a tampered token', make: tamperedToken, message: /not valid/ },
  { name: 'a token signed with another secret', make: wrongSecretToken, message: /not valid/ },
  { name: 'an unsigned "none" token', make: noneAlgorithmToken, message: /not valid/ },
  { name: 'an expired token', make: expiredToken, message: /expired/ },
];

function sendWrite(route, headers = {}) {
  const call = request(app)[route.method](route.url).set(headers);
  return route.body ? call.send(route.body) : call;
}

// Setup
beforeAll(async () => {
  process.env.INGEST_API_KEY = 'test-ingest-key';
  const { generateDataset } = await import('../src/data/generator.js');
  const { buildJsonRepository } = await import('../src/repositories/jsonRepository.js');
  const { initDataStore } = await import('../src/repositories/dataStore.js');
  const { createApp } = await import('../src/app.js');
  await rm(overridesPath, { force: true });
  const dataset = generateDataset({ now: new Date('2026-11-17T10:30:00Z') });
  await initDataStore({ preferred: 'json', jsonRepository: buildJsonRepository(dataset, { persistPath: overridesPath }) });
  app = createApp();
});

afterAll(async () => {
  await rm(overridesPath, { force: true });
});

// Login
describe('POST /api/auth/login', () => {
  test('returns a token and expiresIn for the right username and password', async () => {
    const res = await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }).expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.error).toBeNull();
    expect(res.body.data.expiresIn).toBe(7200);
    expect(typeof res.body.data.token).toBe('string');
  });

  test('the token holds only the admin role and uses HS256', async () => {
    const res = await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }).expect(200);
    const decoded = jwt.decode(res.body.data.token, { complete: true });
    expect(decoded.header.alg).toBe('HS256');
    expect(Object.keys(decoded.payload).sort()).toEqual(['exp', 'iat', 'role']);
    expect(decoded.payload.role).toBe('admin');
  });

  test('rejects a wrong password with 401 and the generic message', async () => {
    const res = await login({ username: TEST_ADMIN_USERNAME, password: 'wrong-password' }).expect(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toBe(INVALID_LOGIN);
  });

  test('rejects a wrong username with the same 401 and message', async () => {
    const res = await login({ username: 'not-the-admin', password: TEST_ADMIN_PASSWORD }).expect(401);
    expect(res.body.error.message).toBe(INVALID_LOGIN);
  });

  test('never sends the password back in a failed response', async () => {
    const res = await login({ username: TEST_ADMIN_USERNAME, password: 'secret-typed-by-user' }).expect(401);
    expect(JSON.stringify(res.body)).not.toContain('secret-typed-by-user');
  });

  test.each([
    ['missing username', { password: 'x' }],
    ['missing password', { username: 'x' }],
    ['empty body', {}],
    ['empty strings', { username: '', password: '' }],
    ['non-text values', { username: 1, password: true }],
    ['too long username', { username: 'a'.repeat(65), password: 'x' }],
  ])('returns 400 for %s', async (label, body) => {
    const res = await login(body).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('returns 429 after 5 failed attempts from the same IP', async () => {
    const ip = freshIp();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await login({ username: TEST_ADMIN_USERNAME, password: 'wrong' }, ip).expect(401);
    }
    const res = await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }, ip).expect(429);
    expect(res.body.success).toBe(false);
    expect(res.body.error.message).toMatch(/Too many login attempts/);
  });

  test('other IPs can still log in while one IP is blocked', async () => {
    await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }).expect(200);
  });
});

// Current admin
describe('GET /api/auth/me', () => {
  test('returns the admin role for a valid token', async () => {
    const res = await request(app).get('/api/auth/me').set(authHeader()).expect(200);
    expect(res.body.data).toEqual({ role: 'admin' });
  });

  test('accepts a token from a real login', async () => {
    const loginRes = await login({ username: TEST_ADMIN_USERNAME, password: TEST_ADMIN_PASSWORD }).expect(200);
    await request(app).get('/api/auth/me').set(authHeader(loginRes.body.data.token)).expect(200);
  });

  test('returns 401 with no token', async () => {
    const res = await request(app).get('/api/auth/me').expect(401);
    expect(res.body.error.message).toMatch(/logged in as admin/);
  });

  test('returns 401 for a token without the Bearer prefix', async () => {
    await request(app).get('/api/auth/me').set('Authorization', validToken()).expect(401);
  });

  test('returns 401 for a token with a different role', async () => {
    const userToken = jwt.sign({ role: 'viewer' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
    await request(app).get('/api/auth/me').set(authHeader(userToken)).expect(401);
  });

  test.each(BAD_TOKENS)('returns 401 for $name with no stack trace', async ({ make, message }) => {
    const res = await request(app).get('/api/auth/me').set(authHeader(make())).expect(401);
    expect(res.body.error.message).toMatch(message);
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.js/);
  });
});

// Write routes
describe.each(WRITE_ROUTES)('$name', (route) => {
  test('returns 401 with no token', async () => {
    const res = await sendWrite(route).expect(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  test.each(BAD_TOKENS)('returns 401 with $name', async ({ make }) => {
    await sendWrite(route, authHeader(make())).expect(401);
  });
});

describe('Write routes with a valid token', () => {
  test('buildings: create, update and delete succeed', async () => {
    const created = await request(app).post('/api/buildings').set(authHeader()).send(building('AUTHB')).expect(201);
    const id = created.body.data.id;
    await request(app).put(`/api/buildings/${id}`).set(authHeader()).send(building('AUTHB')).expect(200);
    await request(app).delete(`/api/buildings/${id}`).set(authHeader()).expect(200);
  });

  test('buildings: cascade delete succeeds', async () => {
    const created = await request(app).post('/api/buildings').set(authHeader()).send(building('AUTHC')).expect(201);
    const buildingId = created.body.data.id;
    await request(app).post('/api/rooms').set(authHeader()).send({ ...room('AUTHC-1'), buildingId }).expect(201);
    const res = await request(app).delete(`/api/buildings/${buildingId}?cascade=true`).set(authHeader()).expect(200);
    expect(res.body.data.removedRooms).toBe(1);
  });

  test('rooms: create, update and delete succeed', async () => {
    const created = await request(app).post('/api/rooms').set(authHeader()).send(room('AUTH-R1')).expect(201);
    const id = created.body.data.id;
    await request(app).put(`/api/rooms/${id}`).set(authHeader()).send(room('AUTH-R1')).expect(200);
    await request(app).delete(`/api/rooms/${id}`).set(authHeader()).expect(200);
  });

  test('schedules: create, update and delete succeed', async () => {
    const created = await request(app).post('/api/schedules').set(authHeader()).send(schedule(21)).expect(201);
    const id = created.body.data.id;
    await request(app).put(`/api/schedules/${id}`).set(authHeader()).send(schedule(21)).expect(200);
    await request(app).delete(`/api/schedules/${id}`).set(authHeader()).expect(200);
  });
});

// Public routes
describe('Public routes need no token', () => {
  test.each([
    '/api/health',
    '/api/buildings',
    '/api/buildings/bld-eng',
    '/api/rooms',
    '/api/rooms/room-bus-120',
    '/api/schedules',
    '/api/waste',
    '/api/dashboard/summary',
    '/api/dashboard/alerts',
    '/api/dashboard/forecast',
    '/api/energy/building/bld-eng',
  ])('GET %s returns 200', async (url) => {
    const res = await request(app).get(url).expect(200);
    expect(res.body.success).toBe(true);
  });

  test('POST /api/recommendations works without a token', async () => {
    const waste = await request(app).get('/api/waste').expect(200);
    const roomIds = waste.body.data.rooms.slice(0, 2).map((item) => item.roomId);
    await request(app).post('/api/recommendations').send({ roomIds }).expect(200);
  });
});

// Ingest
describe('POST /api/energy/ingest keeps its API key', () => {
  test('a valid JWT alone is not enough', async () => {
    await request(app).post('/api/energy/ingest').set(authHeader()).send({ roomId: 'room-eng-101', kwh: 1 }).expect(401);
  });

  test('the x-api-key still works without a JWT', async () => {
    await request(app).post('/api/energy/ingest').set('x-api-key', 'test-ingest-key').send({ roomId: 'room-eng-101', kwh: 1 }).expect(201);
  });
});
