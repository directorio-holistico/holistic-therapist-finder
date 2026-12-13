import { CountryFlag } from "@/components/country-flag";
import { flagSrc } from "@/lib/card-view";
import type { CountryCount } from "@/lib/country-counts";
import { terapeutasCount } from "@/lib/labels";

// Flag and total of published therapists of each country: general information, it does not change with the filters. The country name is
// the accessible text of the flag; a country with no flag file shows its name in writing, so the number never loses its meaning.
// Bandera y total de terapeutas publicados de cada país: información general, no cambia con los filtros. El nombre del país es el texto
// accesible de la bandera; un país sin archivo de bandera muestra su nombre escrito, así el número nunca pierde su sentido.
export function CountryCounts({ counts }: { counts: readonly CountryCount[] }) {
  if (counts.length === 0) return null;
  return (
    <ul aria-label="Terapeutas publicados por país" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-tinta">
      {counts.map((country) => (
        <li key={country.countryId} className="flex items-center gap-2">
          <CountryFlag iso={country.countryIso} name={country.countryName} inline />
          {flagSrc(country.countryIso) === null && <span>{country.countryName}</span>}
          <span className="font-semibold" aria-hidden="true">{country.count}</span>
          <span className="sr-only">{terapeutasCount(country.count)}</span>
        </li>
      ))}
    </ul>
  );
}
