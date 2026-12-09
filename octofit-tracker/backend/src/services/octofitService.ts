import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  const activities = await Activity.find();
  return activities.map(toActivityDTO);
}

export async function createActivity(input: unknown) {
  const body = input as Record<string, unknown>;
  
  // Validate required fields
  if (!body.userId || !body.teamId || !body.type || body.minutes === undefined) {
    throw Object.assign(new Error('Missing required fields: userId, teamId, type, minutes'), { status: 400 });
  }

  // Validate that userId and teamId are valid ObjectIds
  const userIdStr = String(body.userId);
  const teamIdStr = String(body.teamId);
  
  if (!isValidObjectId(userIdStr) || !isValidObjectId(teamIdStr)) {
    throw Object.assign(new Error('userId and teamId must be valid ObjectIds'), { status: 400 });
  }

  // Verify user and team exist
  const user = await User.findById(userIdStr);
  const team = await Team.findById(teamIdStr);
  
  if (!user || !team) {
    throw Object.assign(new Error('User or team not found'), { status: 400 });
  }

  // Compute points (1 point per minute)
  const minutes = Number(body.minutes);
  const points = minutes;

  // Create activity with computed values
  const activity = await Activity.create({
    user: userIdStr,
    team: teamIdStr,
    type: body.type,
    minutes,
    points,
    occurredAt: new Date(),
  });

  return toActivityDTO(activity);
}

export async function listTeams() {
  const teams = await Team.find();
  return teams.map(toTeamDTO);
}

export async function createTeam(input: unknown) {
  const body = input as Record<string, unknown>;
  
  // Validate required fields
  if (!body.name) {
    throw Object.assign(new Error('Team name is required'), { status: 400 });
  }

  // Create team with members if provided
  const teamData: Record<string, unknown> = {
    name: body.name,
    mascot: body.mascot,
    members: Array.isArray(body.members) ? body.members : [],
  };

  const team = await Team.create(teamData);
  return toTeamDTO(team);
}

export async function getLeaderboard() {
  // Aggregate activities by team, sum points, and rank
  const results = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    {
      $sort: { totalPoints: -1 },
    },
    {
      $lookup: {
        from: 'teams',
        localField: '_id',
        foreignField: '_id',
        as: 'teamData',
      },
    },
    {
      $unwind: '$teamData',
    },
    {
      $project: {
        _id: 0,
        teamName: '$teamData.name',
        totalPoints: 1,
      },
    },
  ]);

  // Add rank to each entry
  return results.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  // Decode URL-encoded email
  const decodedEmail = decodeURIComponent(userEmail);

  // Find user by email
  const user = await User.findOne({ email: decodedEmail });
  
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  // Get user's recent activities to identify focus
  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .lean();

  // Determine focus based on activity type or fitness goal
  let preferredFocus = user.fitnessGoal || 'strength';
  if (recentActivities.length > 0) {
    const activityType = recentActivities[0].type;
    if (activityType === 'run') {
      preferredFocus = 'endurance';
    } else if (activityType === 'strength') {
      preferredFocus = 'strength';
    } else if (activityType === 'cycle') {
      preferredFocus = 'endurance';
    }
  }

  // Find workouts matching the preferred focus
  const workouts = await Workout.find({ focus: preferredFocus }).lean();

  // Add reason explaining the suggestion
  return workouts.map((workout) => ({
    ...workout,
    reason: `Based on your recent ${recentActivities[0]?.type || 'activity'} activity and ${preferredFocus} goal`,
  }));
}

function isValidObjectId(id: string): boolean {
  return /^[0-9a-f]{24}$/i.test(id);
}

function toActivityDTO(activity: any) {
  const obj = activity.toObject?.() || activity;
  return {
    ...obj,
    user: obj.user?.toString() || obj.user,
    team: obj.team?.toString() || obj.team,
  };
}

function toTeamDTO(team: any) {
  const obj = team.toObject?.() || team;
  return {
    ...obj,
    members: (obj.members || []).map((m: any) => m.toString?.() || m),
  };
}

export { User };
