import { ImpressoDataProvider, ImpressoGlobalMetadata } from '@/models/ImpressoMetadata'

type DataProviderItem = { id?: string | number; name?: string; title?: string }

/**
 * The name to display for a data provider. Depending on where the item comes from,
 * it has a `name`, a `title` or only an id: use this function wherever a provider
 * is shown, so that its name is the same everywhere.
 */
export const getDataProviderLabel = ({ id, name, title }: DataProviderItem): string =>
  new DataProvidersService().getDataProviderNameById(String(id)) || title || name || String(id)

/**
 * The name of a data provider without its abbreviation: "Swiss National Library"
 * for "Swiss National Library (BNS)". Other additions, as in "Unia (syndicat)", stay.
 */
export const withoutAbbreviation = (name: string): string => name.replace(/\s*\([A-Z]{2,}\)$/, '')

/**
 * @deprecated The middle layer serves the data providers on `data-providers`:
 * use the `dataProviders` service of `@/services` to list or get them. This class
 * only remains as the source of `getDataProviderLabel`, which reads the names
 * already loaded in `window.impressoDataProviders` and so needs no request.
 */
export class DataProvidersService {
  /**
   * Return data provider name by its id.
   * If locale is not provided, browser locale is used.
   * @param id
   * @param locale
   */
  getDataProviderNameById(id: string, locale?: string): string | undefined {
    // Data providers list is in `glob.impressoDataProviders`
    const glob = window as unknown as ImpressoGlobalMetadata
    if (!glob.impressoDataProviders) {
      return undefined
    }

    // Find the data provider by id
    const dataProvider = glob.impressoDataProviders.find(
      (provider: ImpressoDataProvider) => provider.id === id
    )
    if (!dataProvider) {
      return undefined
    }

    // If no names are available, return undefined
    if (!dataProvider.names || !dataProvider.names.length) {
      return undefined
    }

    // Determine which locale to use
    const userLocale = locale || navigator.language || 'en'
    const shortLocale = userLocale.split('-')[0] // Get the language code without region

    // First try to find an exact match for the full locale
    let name = dataProvider.names.find(n => n.langCode === userLocale)?.name

    // If not found, try to find a match for the language code
    if (!name) {
      name = dataProvider.names.find(n => n.langCode === shortLocale)?.name
    }

    // If still not found, use English or the first available name
    if (!name) {
      name = dataProvider.names.find(n => n.langCode === 'en')?.name || dataProvider.names[0]?.name
    }

    return name
  }
}
