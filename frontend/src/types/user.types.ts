export interface User {
  userId: string;
  username: string;
  email: string;
  role: 'admin' | 'developer' | 'viewer';
  createdAt: string;
}
