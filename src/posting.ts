export const posting = () => {
  const selection = window.getSelection()?.toString().trim();
  if (selection) return selection;
  for (const selector of [
    "#job-details",
    ".jobs-description__content",
    ".show-more-less-html__markup",
    '[data-testid="job-description"]',
    "#jobDescriptionText",
    '[itemprop="description"]',
    ".job-description",
    "article",
    "main",
  ]) {
    const text = document
      .querySelector<HTMLElement>(selector)
      ?.innerText?.trim();
    if (text && text.length > 60) return text.slice(0, 30000);
  }
  return "";
};
