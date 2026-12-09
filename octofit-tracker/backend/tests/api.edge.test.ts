import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 60_000);
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('OctoFit API edge cases', () => {
  it('returns 404 instead of 500 for a suggestion email containing a stray percent sign', async () => {
    const response = await request(app).get('/api/workouts/suggestions/%25');
    expect(response.status).toBe(404);
  });

  it('returns 400 instead of 500 when a POST has no body', async () => {
    expect((await request(app).post('/api/activities')).status).toBe(400);
    expect((await request(app).post('/api/teams')).status).toBe(400);
  });
});
