export interface AuthenticatedUser {
  supabaseId: string;
  email: string | null;
  guest: boolean;
  firstName?: string;
  lastName?: string;
  id?: string;
}
