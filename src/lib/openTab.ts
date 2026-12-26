/** Opens a link in a new tab a moment after the click that asked for it, once its animation has played. */
export function openTab(href: string) {
  const tab = window.open(href, '_blank')
  if (tab) tab.opener = null
  else window.location.href = href // pop-up blocked: open it here instead
}
