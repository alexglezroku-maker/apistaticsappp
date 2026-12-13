export const COMPETICIONES = [
  { id: "2014", nombre: "La Liga", pais: "España", cod: "ES" },
  { id: "2021", nombre: "Premier League", pais: "Inglaterra", cod: "EN" },
  { id: "2019", nombre: "Serie A", pais: "Italia", cod: "IT" },
  { id: "2002", nombre: "Bundesliga", pais: "Alemania", cod: "DE" },
  { id: "2015", nombre: "Ligue 1", pais: "Francia", cod: "FR" },
  { id: "2003", nombre: "Eredivisie", pais: "Países Bajos", cod: "NL" },
  { id: "2017", nombre: "Primeira Liga", pais: "Portugal", cod: "PT" },
  { id: "2016", nombre: "Championship", pais: "Inglaterra", cod: "EC" },
  { id: "2013", nombre: "Série A", pais: "Brasil", cod: "BR" },
  { id: "2001", nombre: "Champions League", pais: "Europa", cod: "CL" },
  { id: "2146", nombre: "Europa League", pais: "Europa", cod: "EL" },
  { id: "2133", nombre: "Conference League", pais: "Europa", cod: "CF" },
  { id: "2018", nombre: "Primera División", pais: "Argentina", cod: "AR" },
  { id: "2152", nombre: "MLS", pais: "Estados Unidos", cod: "US" },
  { id: "2000", nombre: "FIFA World Cup", pais: "Mundial", cod: "WC" },
] as const;

export function ligaNombre(id: string): string {
  return COMPETICIONES.find((c) => c.id === id)?.nombre ?? "Liga";
}

export const MARGEN_CASA = 0.07;
export const CUOTA_MIN = 1.01;
export const CUOTA_MAX = 100;
export const RHO_DC = -0.13;
/** Ajuste horario del bot original (UTC-4). */
export const OFFSET_HORAS = -4;
