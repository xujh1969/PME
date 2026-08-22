export async function confirmMissingPackageResources(openConfirmModal, missing, resourceLabel) {
  if (!missing.length) {
    return true;
  }
  return openConfirmModal({
    title: "部分资源无法收集",
    message: "有 " + missing.length + " 个" + resourceLabel + "无法读取。是否继续生成 ZIP？\n\n"
      + missing.slice(0, 5).join("\n"),
    confirmLabel: "继续生成",
    cancelLabel: "取消",
  });
}

export async function showPackageSavedMessage(openMessageModal, label, savedPath) {
  if (!savedPath) {
    return;
  }
  await openMessageModal({ title: "打包完成", message: label + " 已保存到：\n" + savedPath });
}
