import type { ReactNode } from "react";
import { privateMetadata } from "@/lib/seo";

/** Sign-in's return: nothing for search engines, and a title that is the same in every language. */
export const metadata = privateMetadata;

export default function AuthLayout({ children }: { children: ReactNode }) {
  return children;
}
