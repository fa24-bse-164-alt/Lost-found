import { supabase } from '../lib/supabase';

export interface ProfileRow {
  id?: string;
  email: string;
  name: string;
  student_id?: string;
  role?: string;
  avatar_url?: string;
  password?: string;
}

export interface StaffSsoSettings {
  id?: string;
  password: string;
  allowed_emails: string[];
  updated_at?: string;
}

export const syncProfileToSupabase = async (profile: ProfileRow): Promise<ProfileRow | null> => {
  try {
    const normalizedEmail = (profile.email || '').trim().toLowerCase();
    const upsertPayload: Record<string, unknown> = {
      email: normalizedEmail,
      name: profile.name,
      student_id: profile.student_id || '',
      role: profile.role || 'Student',
      avatar_url: profile.avatar_url || '',
    };

    if (profile.password !== undefined) {
      upsertPayload.password = profile.password;
    }

    const { data, error } = await supabase
      .from('profiles')
      .upsert(upsertPayload, { onConflict: 'email' })
      .select()
      .maybeSingle();

    if (error) {
      console.error('syncProfileToSupabase error:', error);

      const { data: insertData, error: insertError } = await supabase
        .from('profiles')
        .insert([upsertPayload])
        .select()
        .maybeSingle();

      if (insertError) {
        console.error('syncProfileToSupabase insert fallback error:', insertError);
        return null;
      }

      return insertData as ProfileRow | null;
    }

    return (data as ProfileRow | null) ?? { ...profile, email: normalizedEmail };
  } catch (err) {
    console.error('syncProfileToSupabase catch error:', err);
    return null;
  }
};

export const findProfileByEmailAndPassword = async (email: string, password: string): Promise<ProfileRow | null> => {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', normalizedEmail)
      .eq('password', password)
      .maybeSingle();

    if (error) {
      console.error('findProfileByEmailAndPassword error:', error);
      return null;
    }
    return data;
  } catch (err) {
    console.error('findProfileByEmailAndPassword catch:', err);
    return null;
  }
};

export const deleteProfileByEmail = async (email: string): Promise<boolean> => {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('email', normalizedEmail);

    if (error) {
      console.error('deleteProfileByEmail error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('deleteProfileByEmail catch:', err);
    return false;
  }
};

export const logUserLogin = async (profile: ProfileRow, source: 'signup' | 'signin' = 'signin') => {
  try {
    const normalizedEmail = (profile.email || '').trim().toLowerCase();
    const { error } = await supabase.from('user_logins').insert([
      {
        email: normalizedEmail,
        name: profile.name || 'Student User',
        student_id: profile.student_id || '',
        login_source: source,
        logged_at: new Date().toISOString(),
      },
    ]);

    if (error) {
      console.error('logUserLogin error:', error);
    }
  } catch (err) {
    console.error('logUserLogin catch:', err);
  }
};

export const fetchStaffProfiles = async (): Promise<ProfileRow[]> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .neq('role', 'Student');
    if (error) {
      console.error('fetchStaffProfiles error:', error);
      return [];
    }
    return data ?? [];
  } catch (err) {
    console.error('fetchStaffProfiles catch:', err);
    return [];
  }
};

const normalizeStaffSsoSettings = (data: any): StaffSsoSettings => {
  const allowedEmails = Array.isArray(data?.allowed_emails)
    ? data.allowed_emails
    : typeof data?.allowed_emails === 'string'
    ? [data.allowed_emails]
    : [];

  const normalizedEmails = Array.from(new Set(
    [...allowedEmails, 'wasi62279@gmail.com']
      .map((email) => (email || '').trim().toLowerCase())
      .filter(Boolean)
  ));

  return {
    id: data?.id || 'staff-sso',
    password: data?.password || 'wasishah',
    allowed_emails: normalizedEmails,
    updated_at: data?.updated_at || new Date().toISOString(),
  };
};

export const fetchStaffSsoSettings = async (): Promise<StaffSsoSettings | null> => {
  try {
    const { data, error } = await supabase
      .from('staff_sso_settings')
      .select('*')
      .maybeSingle();

    if (error) {
      console.error('fetchStaffSsoSettings error:', error);
      return null;
    }

    const defaults: StaffSsoSettings = {
      id: 'staff-sso',
      password: 'wasishah',
      allowed_emails: ['wasi62279@gmail.com'],
      updated_at: new Date().toISOString(),
    };

    if (!data) {
      const { data: insertData, error: insertError } = await supabase
        .from('staff_sso_settings')
        .upsert(defaults, { onConflict: 'id' })
        .select()
        .maybeSingle();

      if (insertError) {
        console.error('fetchStaffSsoSettings fallback insert error:', insertError);
        return defaults;
      }

      return normalizeStaffSsoSettings(insertData ?? defaults);
    }

    return normalizeStaffSsoSettings(data);
  } catch (err) {
    console.error('fetchStaffSsoSettings catch:', err);
    return null;
  }
};

export const saveStaffSsoSettings = async (settings: StaffSsoSettings): Promise<StaffSsoSettings | null> => {
  try {
    const payload = {
      id: 'staff-sso',
      password: settings.password,
      allowed_emails: settings.allowed_emails ?? [],
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('staff_sso_settings')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .maybeSingle();

    if (error) {
      console.error('saveStaffSsoSettings error:', error);
      return null;
    }

    return (data as StaffSsoSettings | null) ?? payload;
  } catch (err) {
    console.error('saveStaffSsoSettings catch:', err);
    return null;
  }
};
