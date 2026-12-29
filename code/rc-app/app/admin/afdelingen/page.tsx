import { requirePageRole } from '@/lib/auth-server';
import BackButton from '../../components/BackButton';
import { getAfdelingen } from '@/lib/data/afdelingen';
import AfdelingenClient from './AfdelingenClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AfdelingenPage() {
  await requirePageRole(['Admin']);
  const afdelingen = await getAfdelingen();

  return (
    <div className="min-h-screen bg-[#03091C] flex flex-col p-2.5 lg:p-5">
      {/* Header */}
      <div className="flex items-center justify-between p-2.5 mb-5">
        <BackButton />
        <h1 className="text-white font-open-sans text-3xl lg:text-4xl font-normal">
          Afdelingen beheren
        </h1>
        <div className="w-[100px]" />
      </div>

      <AfdelingenClient afdelingen={afdelingen} />
    </div>
  );
}
