export function collectSvgBlock(lines, startIndex) {
  const svgLines = [];
  let index = startIndex;

  while (index < lines.length) {
    svgLines.push(lines[index]);
    if (/<\/svg>\s*$/i.test(lines[index])) {
      index += 1;
      break;
    }
    index += 1;
  }

  return { svg: svgLines.join("\n").trim(), nextIndex: index };
}

export function collectSvgDiagramBlock(lines, startIndex) {
  const blockLines = [];
  let index = startIndex;

  while (index < lines.length) {
    blockLines.push(lines[index]);
    if (/<\/div>\s*$/i.test(lines[index])) {
      index += 1;
      break;
    }
    index += 1;
  }

  const block = blockLines.join("\n").trim();
  const scale = normalizeSvgScale(block.match(/\bdata-pme-scale=["']([^"']+)["']/i)?.[1]);
  const svg = block.match(/<svg\b[\s\S]*<\/svg>/i)?.[0]?.trim() || "";
  return { code: svg, scale, nextIndex: index };
}

export function serializeMermaidDiagramNode(node) {
  const diagram = [
    "```mermaid",
    node.attrs?.code || "",
    "```",
  ].join("\n");
  const scale = normalizeMermaidScale(node.attrs?.scale);
  return scale === null ? diagram : `<!-- pme-mermaid-scale: ${scale} -->\n${diagram}`;
}

export function serializeSvgDiagramNode(node) {
  const scale = normalizeSvgScale(node.attrs?.scale);
  if (scale === 100) {
    return node.attrs?.code || "";
  }
  return `<div data-type="svg-diagram" data-pme-scale="${scale}">\n${node.attrs?.code || ""}\n</div>`;
}

export function normalizeSvgScale(scale) {
  const value = Number.parseInt(scale, 10);
  return [25, 50, 75, 100, 125, 150].includes(value) ? value : 100;
}

export function normalizeMermaidScale(scale) {
  const value = Number.parseInt(scale, 10);
  return Number.isFinite(value) ? Math.min(250, Math.max(10, value)) : null;
}
