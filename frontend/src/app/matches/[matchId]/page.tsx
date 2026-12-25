import { notFound } from 'next/navigation';
import MatchCentre from '../../MatchCentre';
export default async function Page({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  if ((await params).matchId !== 'demo') notFound();
  return <MatchCentre />;
}
