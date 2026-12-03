export const getDownloadFileName = (
  disposition: string | undefined,
): string | undefined => {
  if (!disposition) return;

  const extended = /(?:^|;)\s*filename\*\s*=\s*"?UTF-8'[^']*'([^";]+)/i.exec(
    disposition,
  )?.[1];
  if (extended) {
    try {
      const name = decodeURIComponent(extended.trim());
      if (name) return name;
    } catch {
      // Try the plain filename when the extended value is malformed.
    }
  }

  const plain = /(?:^|;)\s*filename\s*=\s*(?:"([^"]+)"|([^;]+))/i.exec(disposition);
  return (plain?.[1] ?? plain?.[2])?.trim() || undefined;
};

export const saveBlobFile = (blob: Blob, fileName: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  try {
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};
