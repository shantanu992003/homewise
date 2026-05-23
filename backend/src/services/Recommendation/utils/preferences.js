// Hard filter out properties that dont fit preferences
/**
 * Returns if the property is within the preferences of filters
 * @param prefs
 * @param property
 * @returns boolean
 */
function meetsHardPreferences(prefs, property) {
  if (prefs.minPrice != null && property.price < prefs.minPrice) return false;
  if (prefs.maxPrice != null && property.price > prefs.maxPrice) return false;
  if (prefs.minBedrooms != null && property.bedrooms < prefs.minBedrooms) return false;
  if (prefs.maxBedrooms != null && property.bedrooms > prefs.maxBedrooms) return false;

  if (prefs.preferredSuburbs?.length && !prefs.preferredSuburbs.includes(property.suburb))
    return false;
  if (prefs.propertyTypes?.length && !prefs.propertyTypes.includes(property.propertyType))
    return false;

  if (
    prefs.capitalGrowthPotentialEnabled &&
    prefs.capitalGrowthPotentialMin != null &&
    property.capitalGrowthPotential < prefs.capitalGrowthPotentialMin
  )
    return false;

  if (
    prefs.rentalYieldEnabled &&
    prefs.rentalYieldMin != null &&
    property.rentalYield < prefs.rentalYieldMin
  )
    return false;

  if (
    prefs.schoolProximityEnabled &&
    prefs.schoolProximityMax != null &&
    property.schoolProximity > prefs.schoolProximityMax
  )
    return false;

  if (
    prefs.transportProximityEnabled &&
    prefs.transportProximityMax != null &&
    property.transportProximity > prefs.transportProximityMax
  )
    return false;

  return true;
}

module.exports = { meetsHardPreferences };
