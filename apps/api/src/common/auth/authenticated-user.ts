export interface AuthenticatedUser {
  supabaseId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  id?: string;
}
