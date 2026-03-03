export type ActivityLevel = 'low' | 'medium' | 'high';
export type Climate = 'cold' | 'moderate' | 'hot';
export type Gender = 'male' | 'female';

export interface UserProfile {
  weight: number; // in kg
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  climate: Climate;
  dailyGoal: number; // in ml
  wakeUpTime: string; // HH:mm
  sleepTime: string; // HH:mm
  reminderInterval: number; // in minutes
  notificationSound: string;
}

export interface DrinkLog {
  id: string;
  amount: number; // in ml
  timestamp: number;
}

export interface AppState {
  profile: UserProfile | null;
  logs: DrinkLog[];
  lastNotificationTime: number | null;
}
