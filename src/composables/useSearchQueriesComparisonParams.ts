import { computed, type ComputedRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Comparable } from '@/logic/queryComparison'
import {
  DefaultSortingMethod,
  Mode,
  Scales,
  SortingMethodNames,
  queryParameterToComparable,
  serializeComparable,
  type ModeValue,
  type Scale,
  type SortingMethodName
} from '@/logic/searchQueriesComparison'

const QueryParameters = Object.freeze({
  Left: 'left',
  Right: 'right',
  Mode: 'mode',
  BarSortingMethod: 'barSorting',
  Scale: 'scale'
})

const firstValue = (value: unknown): string | undefined => {
  if (value == null) return undefined
  return (Array.isArray(value) ? value[0] : value) as string | undefined
}

/**
 * Keeps the state of the search queries comparison page (left/right comparable,
 * mode, scale, sorting) in the URL query parameters.
 */
export const useSearchQueriesComparisonParams = () => {
  const route = useRoute()
  const router = useRouter()

  const param = (name: string) => firstValue(route.query[name])

  const update = (query: Record<string, string | undefined>, withHistory = false) => {
    const updatedQuery = { ...route.query, ...query }
    const navigation = withHistory ? router.push({ query: updatedQuery }) : router.replace({ query: updatedQuery })
    return navigation.catch(() => {})
  }

  const comparableParam = (name: string) =>
    computed<Comparable>(() => queryParameterToComparable(param(name)))

  const leftComparable = comparableParam(QueryParameters.Left)
  const rightComparable = comparableParam(QueryParameters.Right)

  const setComparable = (side: 'left' | 'right', comparable: Comparable) =>
    update({ [QueryParameters[side === 'left' ? 'Left' : 'Right']]: serializeComparable(comparable) }, true)

  const mode: ComputedRef<ModeValue> = computed(() =>
    (param(QueryParameters.Mode) ?? Mode.Inspect) === Mode.Inspect ? Mode.Inspect : Mode.Compare
  )

  const barSortingMethod = computed<SortingMethodName>(() => {
    const value = param(QueryParameters.BarSortingMethod) as SortingMethodName | undefined
    return value != null && SortingMethodNames.includes(value) ? value : DefaultSortingMethod
  })

  const scale = computed<Scale>(() => {
    const value = param(QueryParameters.Scale) as Scale | undefined
    return value != null && Scales.includes(value) ? value : 'linear'
  })

  return {
    leftComparable,
    rightComparable,
    mode,
    barSortingMethod,
    scale,
    setComparable,
    setMode: (value: string) => update({ [QueryParameters.Mode]: value }),
    setBarSortingMethod: (value: string) => update({ [QueryParameters.BarSortingMethod]: value }),
    setScale: (value: string) => update({ [QueryParameters.Scale]: value })
  }
}
