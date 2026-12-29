import { requirePageRole } from '@/lib/auth-server';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePageRole(['Admin']);
  return children;
}
