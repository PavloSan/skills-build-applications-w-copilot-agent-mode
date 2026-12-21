import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid request body'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;

  if (!userId || !teamId || !type || minutes === undefined) {
    throw Object.assign(new Error('Missing required fields: userId, teamId, type, minutes'), { status: 400 });
  }

  if (!mongoose.Types.ObjectId.isValid(String(userId)) || !mongoose.Types.ObjectId.isValid(String(teamId))) {
    throw Object.assign(new Error('Invalid userId or teamId format'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId),
    Team.findById(teamId),
  ]);

  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 400 });
  }
  if (!team) {
    throw Object.assign(new Error('Team not found'), { status: 400 });
  }

  const pointsMultiplier: Record<string, number> = {
    run: 2,
    swim: 2,
    cycle: 2,
    walk: 1,
    lift: 3,
    yoga: 2,
    strength: 3,
  };

  const minutesNum = typeof minutes === 'number' ? minutes : parseInt(String(minutes), 10);
  if (isNaN(minutesNum) || minutesNum <= 0) {
    throw Object.assign(new Error('Invalid minutes value'), { status: 400 });
  }

  const points = minutesNum * (pointsMultiplier[String(type)] ?? 1);

  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes: minutesNum,
    points,
    occurredAt: new Date(),
  });

  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid request body'), { status: 400 });
  }

  const { name, mascot, members } = input as Record<string, unknown>;

  if (!name) {
    throw Object.assign(new Error('Missing required field: name'), { status: 400 });
  }

  if (!mascot) {
    throw Object.assign(new Error('Missing required field: mascot'), { status: 400 });
  }

  const memberIds: string[] = [];
  if (Array.isArray(members)) {
    for (const memberId of members) {
      const memberIdStr = String(memberId);
      if (!mongoose.Types.ObjectId.isValid(memberIdStr)) {
        throw Object.assign(new Error('Invalid member ID format'), { status: 400 });
      }
      const user = await User.findById(memberIdStr);
      if (!user) {
        throw Object.assign(new Error(`User not found: ${memberIdStr}`), { status: 400 });
      }
      memberIds.push(memberIdStr);
    }
  }

  const team = await Team.create({
    name,
    mascot,
    members: memberIds,
  });

  return team.toObject();
}

export async function getLeaderboard() {
  const teamStats = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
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
      $sort: { totalPoints: -1 },
    },
  ]);

  const leaderboard = teamStats.map((stat, index) => ({
    teamName: stat.teamData.name,
    totalPoints: stat.totalPoints,
    rank: index + 1,
  }));

  return leaderboard;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.toLowerCase() });

  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  // Get user's recent activities to determine focus areas
  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .select('type')
    .lean();

  // Determine focus areas based on user's goal and recent activity
  const activityTypes = recentActivities.map((a) => a.type);
  const activityFocusMap: Record<string, string> = {
    run: 'endurance',
    cycle: 'endurance',
    swim: 'cardio',
    walk: 'flexibility',
    yoga: 'flexibility',
    lift: 'strength',
    strength: 'strength',
  };

  // Collect focus areas from recent activities
  const recentFocuses = Array.from(new Set(activityTypes.map((type) => activityFocusMap[type] || 'cardio')));

  // Prioritize by user's fitnessGoal, then by recent activities
  const priorityFocuses = [user.fitnessGoal, ...recentFocuses];
  const uniqueFocuses = Array.from(new Set(priorityFocuses));

  // Find workouts matching priority focuses
  const suggestions: Array<{ title: string; focus: string; minutes: number; difficulty: string; reason: string }> = [];

  for (const focus of uniqueFocuses) {
    const workoutsForFocus = await Workout.find({ focus }).lean();
    for (const workout of workoutsForFocus) {
      let reason = '';
      if (recentActivities.length > 0) {
        const matchingActivityTypes = recentActivities
          .filter((a) => activityFocusMap[a.type] === focus)
          .map((a) => a.type);
        if (matchingActivityTypes.length > 0) {
          reason = `You've been doing ${matchingActivityTypes[0]} activities recently, and ${workout.title} focuses on ${focus}`;
        } else {
          reason = `Based on your ${focus} fitness goal, ${workout.title} will help you improve`;
        }
      } else {
        reason = `${workout.title} focuses on ${focus} to match your fitness goal`;
      }

      suggestions.push({
        title: workout.title,
        focus: workout.focus,
        minutes: workout.minutes,
        difficulty: workout.difficulty,
        reason,
      });

      if (suggestions.length >= 3) break;
    }
    if (suggestions.length >= 3) break;
  }

  return suggestions;
}

export { User };
