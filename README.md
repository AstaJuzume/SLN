# SLN – „Salūnės“ transporto valdymo demo

Demonstracinė transporto valdymo programa su fiktyviais klientų, užsakymų, sąskaitų, transporto, personalo ir kuro įrašais.

## Paleidimas

~~~bash
npm ci
npm run dev
~~~

npm run typecheck patikrina TypeScript tipus. npm run build sukuria statinę versiją aplanke dist. Fiktyvūs PDF ir vaizdo priedai atkuriami prieš paleidimą ir kompiliavimą.

Demo pakeitimai laikomi naršyklės sesijoje. El. pašto siuntimas ir išorinės duomenų integracijos imituojami.

## GitHub Pages

Vieša demonstracija skelbiama adresu https://astajuzume.github.io/SLN/. Atnaujinus kodą, paleiskite npm run build:pages ir įkelkite sugeneruotus index.html, 404.html, .nojekyll bei pages-assets failus į main šaką. Įprastas npm run dev skirtas vietinei peržiūrai.
