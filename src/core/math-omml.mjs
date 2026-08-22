import katex from "katex";
import { mml2omml } from "mathml2omml";
import { ImportedXmlComponent } from "docx";

/**
 * 提取 KaTeX 输出的 <math> 元素并剥离 <semantics>/<annotation> 包装。
 *
 * 注意：不能试图用非贪婪正则"提取 semantics 内部的 mrow"——
 * 公式里普遍存在嵌套 mrow（如 \sum_{i=1}^{n} 的复合下标），
 * 非贪婪匹配会在第一个嵌套 </mrow> 处截断，导致公式内容丢失。
 * 正确做法是只删掉 <semantics>/<annotation> 标签本身，保留全部内容。
 */
function extractCleanMathml(latex, displayMode) {
  const raw = katex.renderToString(latex, {
    output: "mathml",
    throwOnError: false,
    displayMode,
  });
  const match = raw.match(/<math[^>]*>[\s\S]*?<\/math>/i);
  if (!match) throw new Error("KaTeX did not produce a <math> element");
  return match[0]
    .replace(/<semantics>/gi, "")
    .replace(/<\/semantics>/gi, "")
    .replace(/<annotation[\s\S]*?<\/annotation>/gi, "");
}

/**
 * \mathbb 等双线体预处理：mathml2omml 不识别 mathvariant="double-struck"
 * （会输出非法的 m:sty m:val="undefined"）。改为直接替换成 Unicode 双线体
 * 字符，Word 用 Cambria Math 字体原生渲染。
 */
const DOUBLE_STRUCK_CHARS = { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" };

function substituteDoubleStruck(mathml) {
  return mathml.replace(
    /<mi\s+mathvariant="double-struck"\s*>\s*([A-Za-z])\s*<\/mi>/gi,
    (_, ch) => `<mi>${DOUBLE_STRUCK_CHARS[ch.toUpperCase()] || ch}</mi>`,
  );
}

/**
 * 检查 mathml2omml 输出是否有效，无效则抛错让调用方回退到图片渲染。
 */
function validateOmmlOutput(ommlXml, mathml) {
  // OMML 只剩下纯文本运行，但 MathML 中存在结构元素（分式/根号/上下标/矩阵等），
  // 说明结构转换失败、内容被丢弃。
  // 注意：剥运行时必须用精确匹配 <m:r>/<m:r ...>，<m:r[^>]*> 会误匹配 <m:rad>/<m:rPr>。
  const stripped = ommlXml
    .replace(/^<m:oMath[^>]*>/i, "")
    .replace(/<\/m:oMath>\s*$/i, "")
    .replace(/<m:r(?:\s[^>]*)?>[\s\S]*?<\/m:r>/gi, "")
    .trim();
  if (stripped.length === 0 && /<(mfrac|msqrt|mroot|msub|msup|msubsup|mtable|munder|mover|munderover)/i.test(mathml)) {
    throw new Error("OMML conversion truncated (MathML structure lost)");
  }
}

/**
 * 将 OMML XML 字符串转为 docx 组件。
 *
 * 注意：ImportedXmlComponent.fromXmlString 会把 xml2js 的顶层对象（无元素名）
 * 包装成一个 rootKey 为 undefined 的组件，直接插入段落会序列化出非法的
 * <undefined> 包裹元素，导致 Word 报"文件损坏"无法打开。
 * 因此这里取其第一个子组件（真正的 <m:oMath>）。
 */
function ommlXmlToDocxComponent(ommlXml) {
  const wrapper = ImportedXmlComponent.fromXmlString(ommlXml);
  const mathComponent = Array.isArray(wrapper?.root) ? wrapper.root[0] : null;
  if (!mathComponent) {
    throw new Error("Failed to import OMML XML into a docx component");
  }
  return mathComponent;
}

/**
 * 渲染 LaTeX 为 Word 原生 OMML 公式组件。
 *
 * 路径：LaTeX → KaTeX MathML → mathml2omml OMML XML → docx ImportedXmlComponent。
 * 直接导入 OMML XML（而非逐元素映射到 docx Math 类），因此矩阵 <m:m>、
 * n 元运算符 <m:nary>、上下标等全部结构都能保留，公式在 Word 中可编辑。
 * 转换失败时抛出错误，由调用方回退到 KaTeX 图片渲染。
 *
 * @param {string} latex
 * @param {{ displayMode?: boolean }} [options]
 * @returns {{ _isOmml: true, mathObj: import("docx").ImportedXmlComponent }}
 */
export function renderMathOmml(latex, options = {}) {
  const displayMode = options?.displayMode === true;
  const mathml = substituteDoubleStruck(extractCleanMathml(latex, displayMode));
  let ommlXml = mml2omml(mathml);
  // mathml2omml 对无法映射的 mathvariant 输出 m:sty m:val="undefined"（非法），
  // 剥离该样式元素，字符本身保留。
  ommlXml = ommlXml.replace(/<m:sty\s+m:val="undefined"\s*\/>/gi, "");
  validateOmmlOutput(ommlXml, mathml);
  return { _isOmml: true, mathObj: ommlXmlToDocxComponent(ommlXml) };
}