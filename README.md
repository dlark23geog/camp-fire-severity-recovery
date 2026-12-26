# Camp Fire Burn Severity and Recovery

Burn severity mapping and vegetation recovery analysis of the 2018 Camp Fire in Butte County, California, using Landsat 8 imagery and Google Earth Engine.

The Camp Fire started on November 8, 2018 and burned about 153,700 acres, including the towns of Paradise, Magalia and Concow. This project maps how severely each part of the fire burned and tracks how vegetation has recovered from 2017 through 2025.

## Data
- **Imagery:** Landsat 8 Collection 2 Level-2 surface reflectance (`LANDSAT/LC08/C02/T1_L2`), 30 m resolution
- **Fire perimeter and official severity:** Monitoring Trends in Burn Severity (MTBS), USFS/USGS
- **Time windows:** June–September composites for each year, 2017–2025

Landsat was used instead of Sentinel-2 because Earth Engine's Sentinel-2 surface reflectance archive does not reliably cover California before late 2018, and a clean pre-fire image from summer 2018 was required.

## Methods
1. Masked clouds and cloud shadows using the Landsat QA band and built median summer composites.
2. Calculated the Normalized Burn Ratio, NBR = (NIR − SWIR2) / (NIR + SWIR2).
3. Calculated burn severity as dNBR = NBR(summer 2018) − NBR(summer 2019), comparing the same season before and after the fire.
4. Classified dNBR into severity classes using standard USGS thresholds (Key and Benson), with the two moderate classes merged.
5. Compared the result against the official MTBS severity map.
6. Tracked mean summer NDVI from 2017 to 2025 for the whole burn area and for high-severity pixels only.

## Results

### Burn severity
![dNBR map](dnbr_map.png)
![Severity classes](severity_map.png.png)

| Severity class | dNBR range | Acres | Share |
|---|---|---|---|
| Unburned | < 0.10 | 54,775 | 36% |
| Low | 0.10 – 0.27 | 37,377 | 24% |
| Moderate | 0.27 – 0.66 | 52,933 | 34% |
| High | ≥ 0.66 | 8,600 | 6% |
| **Total** | | **153,685** | |

Acreage was calculated inside the MTBS fire perimeter, so the total matches the MTBS mapped area by design.

### Comparison with MTBS
![MTBS official severity](mtbs_comparison.png)

The MTBS map shows more high-severity area than mine. For this fire, MTBS analysts used dNBR thresholds of 0.06, 0.30 and 0.57, compared with the standard 0.10, 0.27 and 0.66 used here. The lower high-severity cutoff (0.57) puts areas such as Concow and Magalia, which scored about 0.66–0.69, firmly in the high class. The same imagery can produce noticeably different severity maps depending on the thresholds chosen, which is why agencies tune them for each fire.

### Vegetation recovery, 2017–2025
![Recovery chart](recovery_chart.png.png)

- Mean summer NDVI across the burn area dropped from about 0.61 to 0.45 after the fire and has recovered to about 0.53, roughly half of what was lost.
- High-severity areas dropped from about 0.81 to 0.32 and have recovered to about 0.62, roughly 60% of what was lost.
- Recovery slowed after 2023. A dip in 2021 matches California's extreme drought year, and a jump in 2023 followed a very wet winter.

## What I learned
- **dNBR measures vegetation damage, not structure damage.** Downtown Paradise scored only about 0.16 ("low") even though the town was largely destroyed, because urban pixels contain little vegetation to lose.
- **dNBR flags any vegetation loss.** Harvested farm fields outside the perimeter showed high dNBR, which is why results must be clipped to the fire perimeter.
- **NDVI recovery does not mean the forest is back.** High-severity areas now have higher NDVI than the burn-wide average because dense shrubs (manzanita, ceanothus, resprouting oaks) are growing in where conifer forest used to be. NDVI can't distinguish shrubs from trees. Telling them apart would need structural data such as lidar.

## Tools
Google Earth Engine (JavaScript API), Landsat 8, MTBS

## Author
Dominic Larkin, Geography, California State University, Chico
Built with guidance from an AI assistant (Claude); I ran the analysis, checked results and wrote the interpretation.
