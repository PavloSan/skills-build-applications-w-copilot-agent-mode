import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  team: { type: Schema.Types.ObjectId, ref: 'Team' },
  fitnessGoal: { type: String, required: true, enum: ['cardio', 'strength', 'flexibility', 'endurance', 'mobility'] },
});

export const User = model('User', userSchema);
