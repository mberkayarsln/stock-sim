import { Href, router } from 'expo-router';

function clearStack(): void {
  if (router.canDismiss()) router.dismissAll();
}

export function resetTo(href: Href): void {
  clearStack();
  router.navigate(href);
}

export function resetAndPush(base: Href, href: Href): void {
  clearStack();
  router.navigate(base);
  router.push(href);
}

export function pushOnTabs(href: Href): void {
  clearStack();
  router.push(href);
}
