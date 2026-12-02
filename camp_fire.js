// Camp Fire burn severity and recovery
var paradise = ee.Geometry.Point([-121.60, 39.76]);

var fire = ee.FeatureCollection('USFS/GTAC/MTBS/burned_area_boundaries/v1')
  .filterBounds(paradise)
  .filter(ee.Filter.eq('Incid_Name', 'CAMP'));

print('Fire records found:', fire.size());
print('Fire details:', fire.first());

Map.centerObject(fire, 11);
Map.setOptions('HYBRID');
Map.addLayer(fire.style({color: 'red', fillColor: '00000000', width: 2}), {}, 'Camp Fire perimeter');
// Step 2: Landsat 8 prep — scale, cloud mask, add NDVI and NBR
var area = fire.geometry().bounds().buffer(3000);

function prepL8(img) {
  var qa = img.select('QA_PIXEL');
  var clear = qa.bitwiseAnd(1 << 3).eq(0)   // no cloud
    .and(qa.bitwiseAnd(1 << 4).eq(0));       // no cloud shadow
  var sr = img.select(['SR_B2', 'SR_B3', 'SR_B4', 'SR_B5', 'SR_B7'])
    .multiply(0.0000275).add(-0.2)           // convert to reflectance
    .rename(['blue', 'green', 'red', 'nir', 'swir2']);
  var ndvi = sr.normalizedDifference(['nir', 'red']).rename('NDVI');
  var nbr = sr.normalizedDifference(['nir', 'swir2']).rename('NBR');
  return ee.Image(sr.addBands(ndvi).addBands(nbr).updateMask(clear)
    .copyProperties(img, ['system:time_start']));
}

function summer(year) {
  return ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterBounds(area)
    .filterDate(ee.Date.fromYMD(year, 6, 1), ee.Date.fromYMD(year, 9, 30))
    .map(prepL8)
    .median()
    .clip(area);
}

var pre = summer(2018);
var post = summer(2019);

var trueColor = {bands: ['red', 'green', 'blue'], min: 0, max: 0.25};
Map.addLayer(pre, trueColor, 'Before: summer 2018');
Map.addLayer(post, trueColor, 'After: summer 2019');
// Step 3: dNBR (difference in Normalized Burn Ratio)
var dnbr = pre.select('NBR').subtract(post.select('NBR')).rename('dNBR');

Map.addLayer(dnbr, {min: -0.1, max: 1, palette: ['1a9850', 'ffffbf', 'fdae61', 'd7191c', '7f0000']}, 'dNBR');
Map.addLayer(fire.style({color: 'black', fillColor: '00000000', width: 2}), {}, 'Perimeter on top');
// Step 4: severity classes and acres in each
var severity = ee.Image(0)
  .where(dnbr.gte(0.10), 1)
  .where(dnbr.gte(0.27), 2)
  .where(dnbr.gte(0.66), 3)
  .updateMask(dnbr.mask())
  .clipToCollection(fire)
  .toInt()
  .rename('severity');

Map.addLayer(severity, {min: 0, max: 3, palette: ['1a9850', 'ffffbf', 'fdae61', 'd7191c']}, 'Severity class');

var acres = ee.Image.pixelArea().divide(4046.86)  // square meters to acres
  .addBands(severity)
  .reduceRegion({
    reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'class'}),
    geometry: fire.geometry(),
    scale: 30,
    maxPixels: 1e9
  });
print('Acres by severity class (0 unburned, 1 low, 2 moderate, 3 high):', acres);
// Step 5: official MTBS severity for 2018 (1 unburned-low, 2 low, 3 moderate, 4 high)
var mtbs = ee.ImageCollection('USFS/GTAC/MTBS/annual_burn_severity_mosaics/v1')
  .filterDate('2018-01-01', '2018-12-31')
  .filterBounds(fire)
  .first()
  .select('Severity');
mtbs = mtbs.updateMask(mtbs.gte(1).and(mtbs.lte(4))).clipToCollection(fire);

Map.addLayer(mtbs, {min: 1, max: 4, palette: ['1a9850', 'ffffbf', 'fdae61', 'd7191c']}, 'MTBS official severity');
// Step 6: summer NDVI every year, all burned area vs high severity only
var highSeverity = severity.eq(3);

var years = ee.List.sequence(2017, 2025);
var recovery = ee.ImageCollection.fromImages(years.map(function(y) {
  var ndvi = summer(y).select('NDVI');
  return ndvi.rename('all_burned')
    .addBands(ndvi.updateMask(highSeverity).rename('high_severity'))
    .set('system:time_start', ee.Date.fromYMD(y, 7, 15).millis());
}));

print(ui.Chart.image.series({
  imageCollection: recovery,
  region: fire.geometry(),
  reducer: ee.Reducer.mean(),
  scale: 30
}).setOptions({
  title: 'Summer NDVI inside the Camp Fire perimeter, 2017–2025',
  vAxis: {title: 'NDVI'},
  lineWidth: 2,
  pointSize: 4
}));