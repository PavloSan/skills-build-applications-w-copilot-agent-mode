import { Schema, model } from 'mongoose';

const workoutSchema = new Schema({
  title: { type: String, required: true },
  focus: { type: String, required: true, enum: ['cardio', 'strength', 'flexibility', 'endurance', 'mobility'] },
  minutes: { type: Number, required: true, min: 1 },
  difficulty: { type: String, required: true, enum: ['beginner', 'intermediate', 'advanced', 'easy', 'moderate'] },
});

export const Workout = model('Workout', workoutSchema);
