import { supabase } from '../lib/supabase';
import { findProfileByEmailAndPassword, logUserLogin, syncProfileToSupabase, type ProfileRow } from './profileService';

interface SignUpPayload {
  name: string;
  email: string;
  studentId: string;
  password: string;
}

interface SignInPayload {
  email: string;
  password: string;
}

const getLocalUsers = (): Array<Record<string, string>> => {
  const stored = localStorage.getItem('app_registered_users');
  if (!stored) return [];

  try {
    return JSON.parse(stored) as Array<Record<string, string>>;
  } catch {
    return [];
  }
};

const saveLocalUsers = (users: Array<Record<string, string>>) => {
  localStorage.setItem('app_registered_users', JSON.stringify(users));
};

export const signUpWithSupabase = async ({ name, email, studentId, password }: SignUpPayload) => {
  const normalizedEmail = email.trim().toLowerCase();
  const finalName = name.trim() || 'Student User';
  const existingUsers = getLocalUsers();
  const alreadyExists = existingUsers.some((user) => user.email?.toLowerCase() === normalizedEmail);

  if (alreadyExists) {
    throw new Error('An account with this email already exists.');
  }

  const profile = await syncProfileToSupabase({
    email: normalizedEmail,
    name: finalName,
    student_id: studentId.trim(),
    role: 'Student',
    password,
  });

  const fallbackProfile: ProfileRow = profile || {
    email: normalizedEmail,
    name: finalName,
    student_id: studentId.trim(),
    role: 'Student',
    password,
  };

  await logUserLogin(fallbackProfile, 'signup');

  const users = getLocalUsers();
  users.push({
    name: fallbackProfile.name,
    email: fallbackProfile.email,
    studentId: fallbackProfile.student_id || '',
    password: fallbackProfile.password || '',
  });
  saveLocalUsers(users);

  return fallbackProfile;
};

export const signInWithSupabase = async ({ email, password }: SignInPayload) => {
  const profile = await findProfileByEmailAndPassword(email, password);

  if (profile) {
    await logUserLogin(profile, 'signin');
    return profile;
  }

  const users = getLocalUsers();
  const matchedUser = users.find((user) => user.email?.toLowerCase() === email.trim().toLowerCase());

  if (matchedUser && matchedUser.password === password) {
    return {
      email: matchedUser.email,
      name: matchedUser.name || 'Student User',
      student_id: matchedUser.studentId || '',
      role: 'Student',
      password,
    } as ProfileRow;
  }

  throw new Error('Invalid email or password.');
};
