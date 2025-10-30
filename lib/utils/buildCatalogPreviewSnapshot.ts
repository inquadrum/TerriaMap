import type { ReactNode } from "react";
import { untracked } from "mobx";
import { getName } from "terriajs/lib/ModelMixins/CatalogMemberMixin";
import { parseCustomMarkdownToReactWithOptions } from "terriajs/lib/ReactViews/Custom/parseCustomMarkdownToReact";

export interface CatalogPreviewSection {
  name: string;
  contentNode: ReactNode;
  isOpen: boolean;
}

interface CatalogPreviewSectionInput {
  name?: string;
  content?: string;
  isOpen?: boolean;
  show?: boolean;
}

export interface CatalogPreviewSnapshot {
  name: string;
  type?: string;
  descriptionNode: ReactNode;
  dataUrl?: string;
  dataSourceMetadataNode: ReactNode;
  serviceMetadataNode: ReactNode;
  infoSections: CatalogPreviewSection[];
}

const emptySnapshot: CatalogPreviewSnapshot = {
  name: "Data",
  type: undefined,
  descriptionNode: null,
  dataUrl: undefined,
  dataSourceMetadataNode: null,
  serviceMetadataNode: null,
  infoSections: []
};

export function buildCatalogPreviewSnapshot(
  catalogItem: any
): CatalogPreviewSnapshot {
  if (!catalogItem) {
    return emptySnapshot;
  }

  const raw = untracked(() => {
    const name = getName(catalogItem) ?? catalogItem?.name ?? "Data";
    const type = catalogItem?.type;
    const description = catalogItem?.description;
    const dataSourceMetadata = catalogItem?.dataSourceMetadata;
    const serviceMetadata = catalogItem?.serviceMetadata;
    const dataUrl =
      catalogItem?.dataUrl ?? catalogItem?.metadataUrl ?? catalogItem?.url;
    const infoSections = (catalogItem?.info ?? []).map(
      (section: CatalogPreviewSectionInput) => ({
        name: section?.name ?? "",
        content: section?.content ?? "",
        isOpen: section?.show ?? section?.isOpen ?? false
      })
    );

    return {
      name,
      type,
      description,
      dataSourceMetadata,
      serviceMetadata,
      dataUrl,
      infoSections
    };
  });

  const parseIfPresent = (value?: string): ReactNode => {
    if (typeof value !== "string") {
      return null;
    }
    if (value.trim().length === 0) {
      return null;
    }
    return parseCustomMarkdownToReactWithOptions(value, undefined, {
      catalogItem
    });
  };

  return {
    name: raw.name,
    type: raw.type,
    descriptionNode: parseIfPresent(raw.description),
    dataUrl: raw.dataUrl,
    dataSourceMetadataNode: parseIfPresent(raw.dataSourceMetadata),
    serviceMetadataNode: parseIfPresent(raw.serviceMetadata),
    infoSections: raw.infoSections.map(
      (section: CatalogPreviewSectionInput) => ({
        name: section.name ?? "",
        contentNode: parseIfPresent(section.content),
        isOpen: section.isOpen ?? false
      })
    )
  };
}
