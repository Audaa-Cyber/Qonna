# Agricultural data coverage

## Crop catalogue

The app catalogue covers major crop groups reported in Ethiopian agricultural statistics, with emphasis on Amhara and Oromia:

- Cereals: teff, bread/durum wheat, food/malt barley, maize, sorghum, finger millet and rice
- Pulses: faba bean, field pea, chickpea, lentil, haricot bean and soybean
- Oilseeds: sesame, noug/niger seed, linseed, sunflower, rapeseed and groundnut
- Vegetables: tomato, onion, garlic, red pepper, Ethiopian kale and cabbage
- Roots/tubers: potato, sweet potato and enset
- Other crops: coffee, chat, sugarcane, ginger and selected fruits

The source catalogue is in `src/lib/ethiopian-crops.ts`. Check that file before adding duplicates or changing crop labels.

## Important distinctions

1. A crop appearing in the farm-profile dropdown does not mean QONNA has a trained classifier for it.
2. A crop photo being analysed by Gemini does not mean the model has been validated for that crop or disease.
3. The PlantVillage baseline currently filters dedicated model candidates only for maize, tomato, potato and orange. Its score is a raw model score, not a calibrated disease probability.
4. The catalogue is not a crop calendar. Sowing and harvesting windows need localized data.

## Calendar data requirements

Every future calendar record should include at least:

- Crop and variety, where known
- Woreda/kebele or explicit agro-ecological zone
- Altitude band and rainfed/irrigated system
- Season (Meher, Belg or irrigated)
- Activity (land preparation, sowing, weeding, harvest)
- Date range and calendar basis (Gregorian or Ethiopian calendar)
- Source organization, document/date and page/table
- Local validation status and last-reviewed date

Do not turn a regional average into a precise date recommendation.
