import { loadImageResource } from "../core/image-resource-loader.mjs";

export function createExportResourceLoader({
  files,
  isTauri,
  loadLocalImageResource,
  selectedPath,
}) {
  return (source) => loadImageResource(source, {
    files,
    isTauri,
    loadLocalImageResource,
    selectedPath,
  });
}
