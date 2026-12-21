"use client";

import { createContext } from "react";
import type { NameMap } from "@/engine/givenNames";

/**
 * The names of the game on screen in the languages known (engine/givenNames.ts), for useI18n's text() to show a name
 * the game master gave in the reader's language. Outside a game there are none, and text() reads only the data's.
 */
export const GameNames = createContext<NameMap | undefined>(undefined);
