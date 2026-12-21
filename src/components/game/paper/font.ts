import { Literata } from "next/font/google";

/**
 * The newspaper's face (owner, 1 December, plan "The look, round 2"): Literata, a book serif under the OFL with
 * Cyrillic and Ukrainian letters, for the whole paper in every language and era; its name and headlines bold.
 */
export const paperFont = Literata({ subsets: ["latin", "cyrillic"], style: ["normal", "italic"], display: "swap" });
