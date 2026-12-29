import { requirePageRole } from '@/lib/auth-server';
import { redirect } from 'next/navigation';
import { getVoorwerpByVolgnummer } from '@/lib/data/voorwerpen';
import HandleVoorwerpClient from './HandleVoorwerpClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function HandleVoorwerpPage({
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
    <HandleVoorwerpClient voorwerp={voorwerp} volgnummer={volgnummer} />
  );
}
