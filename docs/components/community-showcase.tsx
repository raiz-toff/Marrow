import { listCommunityShares } from '@/lib/community';
import { CopyCommand } from '@/components/agent-setup-card';
import { CommunityGalleryClient } from '@/components/community-gallery-client';

export async function CommunityShowcase() {
  const initialItems = await listCommunityShares();

  return (
    <CommunityGalleryClient
      initialItems={initialItems}
      copyCmd={<CopyCommand command="marrow share net.yaml --public" />}
    />
  );
}
