import {useTitle} from '../lib/title';
import {inventory} from './inventory-store';
import {useLocation, useParams} from 'wouter';
import {ListingEditor} from './ListingEditor';
import {EmptyState} from '@ex-operato/design-kit';

export function NewListing() {
  const [, navigate] = useLocation();
  useTitle('New Listing');
  return <ListingEditor onClose={() => navigate('/manage')} />;
}

export default function ListingEdit() {
  const {id} = useParams<{id: string}>();
  const [, navigate] = useLocation();
  const all = inventory(s => s.data);
  const listing = all?.find(l => l.id === id);
  useTitle(listing ? `Edit ${listing.brand} ${listing.model}` : 'Edit Listing');
  if (listing) return <ListingEditor key={listing.id} listing={listing} onClose={() => navigate('/manage')} />;
  if (!all) return null;
  return <EmptyState title="Not found">This listing doesn’t exist anymore.</EmptyState>;
}
