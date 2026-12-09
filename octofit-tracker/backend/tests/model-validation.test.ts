import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Activity, Team, User, Workout } from '../src/models/index.js';

describe('model validation', () => {
  it('rejects blank strings and malformed email while trimming valid values', () => {
    const invalidUser = new User({ name: '  ', email: 'not-an-email', fitnessGoal: '  ' }).validateSync();
    expect(invalidUser?.errors.name).toBeDefined();
    expect(invalidUser?.errors.email).toBeDefined();
    expect(invalidUser?.errors.fitnessGoal).toBeDefined();

    const user = new User({ name: ' Mona ', email: ' mona@example.com ', fitnessGoal: ' mobility ' });
    expect(user.validateSync()).toBeUndefined();
    expect(user.toObject()).toMatchObject({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'mobility' });
    const invalidTeam = new Team({ name: ' ', mascot: ' ' }).validateSync();
    expect(invalidTeam?.errors.name).toBeDefined();
    expect(invalidTeam?.errors.mascot).toBeDefined();
    expect(new Workout({ title: ' ', focus: ' ', minutes: 1, difficulty: ' ' }).validateSync()?.errors)
      .toMatchObject({ title: expect.anything(), focus: expect.anything(), difficulty: expect.anything() });
  });

  it('requires finite positive minutes and finite nonnegative activity points', () => {
    const activity = {
      user: new mongoose.Types.ObjectId(),
      team: new mongoose.Types.ObjectId(),
      type: 'walk',
      minutes: 1,
      points: 0,
      occurredAt: new Date(),
    };
    expect(new Activity(activity).validateSync()).toBeUndefined();
    expect(new Activity({ ...activity, type: ' ' }).validateSync()?.errors.type).toBeDefined();
    for (const minutes of [0, -1, Infinity, -Infinity]) {
      expect(new Activity({ ...activity, minutes }).validateSync()?.errors.minutes).toBeDefined();
      expect(new Workout({ title: 'Walk', focus: 'mobility', minutes, difficulty: 'easy' }).validateSync()?.errors.minutes).toBeDefined();
    }
    for (const points of [-1, Infinity, -Infinity]) {
      expect(new Activity({ ...activity, points }).validateSync()?.errors.points).toBeDefined();
    }
    expect(new Activity({ ...activity, minutes: 0.5, points: 0.5 }).validateSync()).toBeUndefined();
    expect(new Workout({ title: ' Walk ', focus: 'mobility', minutes: 0.5, difficulty: 'easy' }).validateSync()).toBeUndefined();
  });
});

describe('API model validation errors', () => {
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
  }, 60_000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongo) await mongo.stop();
  });

  it('returns 400 for invalid model values and does not persist them', async () => {
    const team = await Team.create({ name: 'Octocats', mascot: 'Mona' });
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'endurance' });
    const app = createApp();

    const activity = await request(app).post('/api/activities').send({
      userId: user._id.toString(), teamId: team._id.toString(), type: 'run', minutes: 0,
    });
    expect(activity.status).toBe(400);
    expect(activity.body.error).toBeTruthy();
    expect(await Activity.countDocuments()).toBe(0);

    const malformedMinutes = await request(app).post('/api/activities').send({
      userId: user._id.toString(), teamId: team._id.toString(), type: 'run', minutes: 'invalid',
    });
    expect(malformedMinutes.status).toBe(400);
    expect(await Activity.countDocuments()).toBe(0);

    const invalidTeam = await request(app).post('/api/teams').send({ name: ' ', mascot: 'Mona' });
    expect(invalidTeam.status).toBe(400);
    expect(invalidTeam.body.error).toBeTruthy();
    expect(await Team.countDocuments()).toBe(1);
  });
});
