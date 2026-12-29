import { generateOGImage } from 'fumadocs-ui/og';
import { appName } from '@/lib/shared';

export const alt = 'Marrow — Declarative Network Topology Studio';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return generateOGImage({
    title: 'Declarative Network Topology Studio',
    description:
      'Compile YAML into self-contained, interactive, offline HTML network diagrams — plus 38 shadcn/ui hardware & topology components.',
    site: appName,
  });
}
