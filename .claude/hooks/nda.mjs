// Forbidden-on-the-site figures (public-safe.md, Kaze 2026-12-16). Both EN and TR number formats.
export const FORBIDDEN = [
  ["70[,.]?968", "exact ads launched"], ["1[,.]842", "campaigns"], ["108[,.]838", "competitor ads"],
  ["\\b325\\b(?=\\s*(active\\s+)?(rival|competitor|rakip|aktif))", "competitors"], ["16[,.]792", "language versions"],
  ["5[,.]421", "creatives localized"], ["15[,.]199", "AI creatives"], ["24[,.]417", "pipeline runs"],
  ["\\b379\\b", "triage errors"], ["375\\s?(K|bin)", "error events"], ["4[,.]140", "error signatures"],
  ["692\\s?(K|bin)", "ledger rows"], ["\\b922\\b", "alternative runs"], ["\\b156\\b(?=\\s*(alternative|alternatif))", "alternatives"],
  ["\\b373\\b", "leave requests"], ["2[,.]219", "applications"], ["1[,.]165", "filtered applicants"], ["1[,.]054", "to a human"],
  ["(%\\s?55|55\\s?%)", "phantom cost share"], ["(%\\s?12|12\\s?%)(?=[^.\\n]{0,40}(gap|fark|ledger|defter|invoice|fatura))", "ledger gap"],
  ["~\\s?(%\\s?6(?!\\d)|(?<!\\d)6\\s?%)", "spend vs manual"], ["90\\s?%\\s?\\+|%\\s?90\\s?\\+", "cheaper per creative"], ["\\$\\s?0[,.]07", "cost per video"],
  ["six-figure|altı haneli", "budget size"], ["1[,.]6\\s?[–-]\\s?1[,.]9", "LTV4 ROAS"], ["1[,.]93\\s?[x×]", "best template ROAS"],
  ["2[,.]8\\s?[x×]", "tested creatives"], ["~?\\s?15\\s?(points|puan)", "question hook"], ["~?\\s?(%\\s?21|21\\s?%)", "super winners"],
  ["8[,.]200", "creatives a month"], ["2[,.]500\\s?(h|saat)", "hours automated"], ["74\\s?(K|bin)", "creatives tagged"],
  ["94\\s?(K|bin)", "analyses"], ["\\b891\\b", "chat launches"], ["3[,.]327", "UA changes"], ["~?\\s?115\\s?(tools|araç)", "KB tools"],
  ["5[,.]099", "ad sets"], ["22\\s?(ad accounts|reklam hesab)", "ad accounts"], ["30\\s?(brands|marka)", "portfolio size"],
  ["(%\\s?96|96\\s?%)", "leave approval rate"], ["(%\\s?74|74\\s?%)", "leave within 24h"], ["(%\\s?52|52\\s?%)", "filtered share"],
  ["(%\\s?72|72\\s?%)\\s?(→|to|'den)", "run success before"], ["(%\\s?98[,.]5|98[,.]5\\s?%)", "run success after"],
];
export function ndaHits(text) {
  const hits = [];
  for (const [re, what] of FORBIDDEN) if (new RegExp(re, "iu").test(text)) hits.push(what);
  return hits;
}
