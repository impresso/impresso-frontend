const helpers = {}

const timelineValuesSorter = (a, b) => a.t - b.t

helpers.groupBy = (data, key) =>
  data.reduce((reduced, item) => {
    ;(reduced[item[key]] = reduced[item[key]] || []).push(item)
    return reduced
  }, {})

helpers.excerpt = (text, { maxWords = 15, maxChars = 300 } = {}) => {
  const words = text.split(/\s+/)
  let result
  if (words.length > maxWords) {
    result = words.slice(0, maxWords).join(' ')
  } else {
    result = text
  }
  if (result.length > maxChars) {
    return `${result.substr(0, maxChars)} [...]`
  }
  return `${result} [...]`
}

helpers.isEntity = type => ['person', 'location'].indexOf(type) !== -1

helpers.timeline = {}

/**
 * Add empty intervals to a list of timeline items (Item is a `{ w, t, w1, p }` object).
 * Interval value is `t` and it can be either a number of a date. Intervals are considered
 * with an interval unit which is either `number`, `year` or `month`.
 * @template T
 * @param {T[]} values timeline item values
 * @param {string} unit interval units
 * @return {T[]}
 */
helpers.timeline.addEmptyIntervals = (values, unit = 'number') => {
  if (!values.length) {
    return []
  }
  // add zeroes to values array. Use the current extent.
  const vs = [values[0]]

  for (let i = 1, l = values.length; i < l; i += 1) {
    let diff
    switch (unit) {
      case 'year':
        diff = Math.round((values[i].t - values[i - 1].t) / (365 * 24 * 60 * 60 * 1000))
        break
      case 'month':
        diff = Math.round((values[i].t - values[i - 1].t) / (30 * 24 * 60 * 60 * 1000))
        break
      case 'day':
        diff = Math.round((values[i].t - values[i - 1].t) / (24 * 60 * 60 * 1000))
        break
      default:
        diff = values[i].t - values[i - 1].t
    }
    for (let j = 1; j < diff; j += 1) {
      let newValue
      switch (unit) {
        case 'year':
          newValue = new Date(values[i - 1].t)
          newValue.setFullYear(values[i - 1].t.getFullYear() + j)
          break
        case 'month':
          newValue = new Date(values[i - 1].t)
          newValue.setMonth(values[i - 1].t.getMonth() + j)
          break
        case 'day':
          newValue = new Date(values[i - 1].t)
          newValue.setDate(values[i - 1].t.getDate() + j)
          break
        default:
          newValue = values[i - 1].t + j
      }
      vs.push({
        t: newValue,
        w: 0,
        w1: 0,
        p: 0
      })
    }
    vs.push(values[i])
  }
  return vs
}

/**
 * Add a zero for every year of the range (both ends included) that has no value.
 * @param {{ t: number, w: number }[]} timelineValues values with the year as `t`
 * @param {[number, number]} timelineRange first and last year
 */
helpers.timeline.addEmptyYearsWithRange = (timelineValues, timelineRange) => {
  if (!timelineRange) return timelineValues
  const [rangeMin, rangeMax] = timelineRange.map(Number)
  if (!(rangeMax >= rangeMin)) return timelineValues

  const presentYears = new Set(timelineValues.map(({ t }) => t))
  const emptyValues = Array.from({ length: rangeMax - rangeMin + 1 }, (_, i) => rangeMin + i)
    .filter(year => !presentYears.has(year))
    .map(year => ({ t: year, w: 0 }))

  return [...timelineValues, ...emptyValues].sort(timelineValuesSorter)
}

function parseDate(date, resolution) {
  if (resolution == null || resolution === 'year') return parseInt(date, 10)
  if (resolution === 'month') return new Date(`${date}-01T00:00:00Z`)
  if (resolution === 'day') return new Date(date)
  throw new Error(`Unknown resolution: "${resolution}"`)
}

helpers.timeline.fromBuckets = (buckets, resolution) => {
  const values = buckets
    .map(d => ({
      ...d,
      w: d.count,
      w1: 0,
      t: parseDate(d.value, resolution)
    }))
    .sort((a, b) => a.t - b.t)
  // add zeroes
  return helpers.timeline.addEmptyIntervals(values, resolution)
}

helpers.numbers = {}

/**
 * Like `Number#toFixed` but only if there is a decimal part
 * longer than `decimalPlaces`.
 */
helpers.numbers.toFixedOptional = (value, decimalPlaces) => {
  const [integerPart, decimalPart] = `${value}`.split('.')

  if (decimalPart !== undefined) {
    return `${integerPart}.${decimalPart.slice(0, decimalPlaces)}`
  }
  return integerPart
}

const Helpers = {
  install(Vue) {
    Vue.helpers = helpers
    Vue.prototype.$helpers = helpers
  },
  ...helpers
}

export default Helpers
