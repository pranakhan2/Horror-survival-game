/** Carries a saved game out of the browser and back: as a file, by the device's share sheet, or as copied text. */

/** Shares the file where the device can (iPad and iPhone), and downloads it elsewhere. */
export async function exportSaveFile(save: string, fileName: string): Promise<void> {
  const file = new File([save], fileName, { type: 'application/json' });
  if (isTouchDevice() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return; // closed by the player
    }
  }
  const address = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = address;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(address), 10_000);
}

/** Returns false where the browser does not allow it (a page not served securely, for one). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Asks for a file and returns its text. Never resolves when the player changes his mind. */
export function chooseTextFile(): Promise<string> {
  return new Promise((resolve) => {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json,application/json,text/plain';
    picker.addEventListener('change', () => { void picker.files?.[0]?.text().then(resolve); });
    picker.click();
  });
}

function isTouchDevice(): boolean {
  return navigator.maxTouchPoints > 0;
}
