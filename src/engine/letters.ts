/** The font loads after the page, so nothing waits for it. Whoever draws words on a canvas asks here first. */
export function letters(font = '600 20px "Archivo"', text?: string): Promise<unknown> {
  const link = document.querySelector<HTMLLinkElement>('link[href*="family=Archivo"]');
  const styles = !link || link.media === "all" ? Promise.resolve() : new Promise((r) => { link.addEventListener("load", r); link.addEventListener("error", r); });
  const ready = styles.then(() => document.fonts.load(font, text)).catch(() => {});
  return Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]); // a slow font never stops the page
}
