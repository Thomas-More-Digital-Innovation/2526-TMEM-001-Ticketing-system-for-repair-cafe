import { requirePageRole } from '@/lib/auth-server';
import { redirect } from 'next/navigation';
import { getVoorwerpByVolgnummer } from '@/lib/data/voorwerpen';
import AfwerkingClient from './AfwerkingClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AfwerkingPage({
  params,
}: {
  params: Promise<{ volgnummer: string }>;
}) {
  await requirePageRole(['Admin', 'Student']);
  const { volgnummer } = await params;
  
  // Fetch voorwerp data on server
  const voorwerp = await getVoorwerpByVolgnummer(volgnummer);

  if (!voorwerp) {
    return redirect('/student');
  }

  return (
    <AfwerkingClient voorwerp={voorwerp} volgnummer={volgnummer} />
  );
}
