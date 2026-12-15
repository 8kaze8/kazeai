/**
 * Self-hosted fonts (P-ASSET-01), one `next/font/local` instance per file so
 * each keeps its `unicode-range` exactly like the prototype's os.css.
 * The family names are the prototype's literal names, because canvases draw
 * with them (`44px "Jersey 10"`) and tokens.css stacks them in `--display`,
 * `--body` and `--mono`. Only Jersey 10 (latin) is preloaded.
 *
 * Apply `fontVariables` to <html>: it pulls every @font-face into the page.
 */
import localFont from "next/font/local";

export const jerseyLatin = localFont({
  src: "../../../app/fonts/Jersey10-400-latin.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  preload: true,
  adjustFontFallback: false,
  variable: "--font-jersey10-400-latin",
  declarations: [
    { prop: "font-family", value: "'Jersey 10'" },
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

export const jerseyLatinExt = localFont({
  src: "../../../app/fonts/Jersey10-400-latin-ext.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-jersey10-400-latin-ext",
  declarations: [
    { prop: "font-family", value: "'Jersey 10'" },
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

export const plexSans400Latin = localFont({
  src: "../../../app/fonts/IBMPlexSans-400-latin.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-ibmplexsans-400-latin",
  declarations: [
    { prop: "font-family", value: "'IBM Plex Sans'" },
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

export const plexSans400LatinExt = localFont({
  src: "../../../app/fonts/IBMPlexSans-400-latin-ext.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-ibmplexsans-400-latin-ext",
  declarations: [
    { prop: "font-family", value: "'IBM Plex Sans'" },
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

export const plexSans600Latin = localFont({
  src: "../../../app/fonts/IBMPlexSans-600-latin.woff2",
  weight: "600",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-ibmplexsans-600-latin",
  declarations: [
    { prop: "font-family", value: "'IBM Plex Sans'" },
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

export const plexSans600LatinExt = localFont({
  src: "../../../app/fonts/IBMPlexSans-600-latin-ext.woff2",
  weight: "600",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-ibmplexsans-600-latin-ext",
  declarations: [
    { prop: "font-family", value: "'IBM Plex Sans'" },
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

export const plexMonoLatin = localFont({
  src: "../../../app/fonts/IBMPlexMono-500-latin.woff2",
  weight: "500",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-ibmplexmono-500-latin",
  declarations: [
    { prop: "font-family", value: "'IBM Plex Mono'" },
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});

export const plexMonoLatinExt = localFont({
  src: "../../../app/fonts/IBMPlexMono-500-latin-ext.woff2",
  weight: "500",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-ibmplexmono-500-latin-ext",
  declarations: [
    { prop: "font-family", value: "'IBM Plex Mono'" },
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

export const plexMonoPi = localFont({
  src: "../../../app/fonts/IBMPlexMono-500-pi.woff2",
  weight: "500",
  style: "normal",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  variable: "--font-ibmplexmono-500-pi",
  declarations: [
    { prop: "font-family", value: "'IBM Plex Mono'" },
    {
      prop: "unicode-range",
      value: "U+2190-21FF, U+221E, U+2500-25FF, U+2713",
    },
  ],
});

export const fontVariables = [
  jerseyLatin.variable,
  jerseyLatinExt.variable,
  plexSans400Latin.variable,
  plexSans400LatinExt.variable,
  plexSans600Latin.variable,
  plexSans600LatinExt.variable,
  plexMonoLatin.variable,
  plexMonoLatinExt.variable,
  plexMonoPi.variable,
].join(" ");
