import { ActivityLevel, Climate, Gender } from './types';

export const CALCULATE_WATER = (
  weight: number, 
  age: number, 
  gender: Gender, 
  activity: ActivityLevel, 
  climate: Climate
): number => {
  // Base calculation: 35ml per kg for adults
  let base = weight * 35;
  
  // Age adjustment
  if (age < 30) base += 200;
  else if (age > 55) base -= 200;

  // Gender adjustment
  if (gender === 'male') base += 300;
  
  // Activity adjustment
  if (activity === 'medium') base += 500;
  if (activity === 'high') base += 1000;
  
  // Climate adjustment
  if (climate === 'moderate') base += 250;
  if (climate === 'hot') base += 750;
  
  return Math.round(base);
};

export const ACTIVITY_OPTIONS = [
  { value: 'low', label: 'منخفض (مكتب)' },
  { value: 'medium', label: 'متوسط (مشي/حركة)' },
  { value: 'high', label: 'عالي (رياضة)' },
];

export const CLIMATE_OPTIONS = [
  { value: 'cold', label: 'بارد' },
  { value: 'moderate', label: 'معتدل' },
  { value: 'hot', label: 'حار' },
];

export const GENDER_OPTIONS = [
  { value: 'male', label: 'ذكر' },
  { value: 'female', label: 'أنثى' },
];

export const SOUND_OPTIONS = [
  { value: 'default', label: 'افتراضي' },
  { value: 'water-drop', label: 'قطرة ماء' },
  { value: 'chime', label: 'جرس هادئ' },
];

export const DEFAULT_REMINDER_INTERVAL = 60; // 60 minutes
