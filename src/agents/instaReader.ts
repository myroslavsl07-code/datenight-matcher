import { getProfile, InstaProfile } from '../data/mockProfiles';

export async function readInstagramProfile(username: string): Promise<InstaProfile> {
  try {
    const profile = getProfile(username);
    return profile;
  } catch (err) {
    throw new Error(`instaReader failed for ${username}: ${(err as Error).message}`);
  }
}
