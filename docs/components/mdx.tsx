import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';
import {
  MarrowEmbed,
  CableBadge,
  DeviceLink,
  VlanBadge,
  NetworkTable,
  DeviceCard,
  PortStrip,
} from '@marrow/ui';
import { ComponentPreview } from './component-preview';
import { ShellBlockViewer } from './ui-specimens';
import {
  ReloadWorkflowVisual,
  CompilePipelineVisual,
  ArchetypeDecisionVisual,
  AgentGoldenLoopVisual,
  EmbeddingProtocolVisual,
  SpaciousGridArchitectureVisual,
  SelfHealingLoopVisual,
  PackageLayersVisual,
  TierHierarchyVisual,
} from './visual-flows';

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    ComponentPreview,
    ShellBlockViewer,
    ReloadWorkflowVisual,
    CompilePipelineVisual,
    ArchetypeDecisionVisual,
    AgentGoldenLoopVisual,
    EmbeddingProtocolVisual,
    SpaciousGridArchitectureVisual,
    SelfHealingLoopVisual,
    PackageLayersVisual,
    TierHierarchyVisual,
    MarrowEmbed,
    CableBadge,
    DeviceLink,
    VlanBadge,
    NetworkTable,
    DeviceCard,
    PortStrip,
    ...components,
  } satisfies MDXComponents;
}

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
