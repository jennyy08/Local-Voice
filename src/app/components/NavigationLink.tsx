import type { ComponentProps } from "react";

export default function NavigationLink({ href, navigate, children, ...props }: ComponentProps<"a"> & { href: string; navigate: (href: string) => void }) {
  return <a {...props} href={href} onClick={event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(href);
  }}>{children}</a>;
}
