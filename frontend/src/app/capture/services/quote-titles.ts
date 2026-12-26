const titleListFormat = new Intl.ListFormat('en')

/** Such as “Cold tea” and “Dark hall”, with the quotation marks. */
export function quoteTitles(titles: readonly string[]): string {
  return titleListFormat.format(titles.map((title) => `“${title}”`))
}
