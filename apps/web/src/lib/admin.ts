/** Safe admin fields returned by the API session endpoint. */
export interface AdminSummary {
  id: string;
  email: string;
  name: string;
  language: 'AR' | 'EN';
  twoFactorEnabled: boolean;
}
